import type { Producer, ProducerItem, ProducerRequest } from '@nutriscan/shared';
import { and, asc, eq, inArray, notInArray, sql } from 'drizzle-orm';

import type { Database } from '../../db/client.js';
import { ehUuid } from '../../db/conversoes.js';
import {
  contasProdutor,
  fotosProdutor,
  itensCatalogo,
  pedidosProdutor,
  produtores,
  propostasItem,
} from '../../db/schema.js';
import { comCatalogo, type LinhaItem, paraItemPublico } from './catalogo.js';
import { idDoProdutor, produtorDoPedido } from './pedidos.js';

/** O que as rotas usam. */
export type RepositorioProdutores = {
  listar: () => Promise<Producer[]>;
  buscar: (id: string) => Promise<Producer | null>;
  /** O JPEG de uma foto publicada, ou null. */
  foto: (id: string) => Promise<Buffer | null>;
  /** Grava um pedido pendente (com a conta que enviou, se estava logada) e devolve o id. */
  criarPedido: (pedido: ProducerRequest, usuarioId: string | null) => Promise<string>;
};

export type Pedido = {
  id: string;
  dados: ProducerRequest;
  status: string;
  criadoEm: Date;
  /** A conta que enviou, se estava logada. */
  usuarioId: string | null;
};

export type ResultadoAprovacao =
  | {
      ok: true;
      produtor: Producer;
      /**
       * ligada: o pedido veio de uma conta logada, que agora cuida do catálogo; outro_produtor:
       * a conta já cuida de outro produtor (uma conta, um produtor); sem_conta: enviado sem login.
       */
      conta: 'ligada' | 'outro_produtor' | 'sem_conta';
    }
  | { ok: false; motivo: 'nao_encontrado' | 'sem_local' };

/** O que os scripts do autor usam (importar, aprovar e recusar pedidos). */
export type AdminProdutores = {
  /**
   * Substitui todos os produtores pelos da lista (quem saiu do arquivo sai do mapa), grava as
   * fotos id → JPEG e troca o catálogo de quem está em `catalogos` — menos de quem tem conta no
   * app (esses cuidam do catálogo pelo app; os ids voltam em `ignorados`). Foto que nenhum
   * produtor, item ou proposta usa é apagada.
   */
  substituir: (
    lista: readonly Producer[],
    fotos?: ReadonlyMap<string, Buffer>,
    catalogos?: ReadonlyMap<string, readonly ProducerItem[]>,
  ) => Promise<{ ignorados: string[] }>;
  pedidosPendentes: () => Promise<Pedido[]>;
  /**
   * Cria o produtor a partir do pedido pendente (ver `produtorDoPedido`) e marca o pedido como
   * aprovado, na mesma transação.
   */
  aprovarPedido: (id: string) => Promise<ResultadoAprovacao>;
  recusarPedido: (id: string) => Promise<boolean>;
  /** Produtores criados por pedido (os do arquivo saem pelo arquivo). */
  produtoresDePedido: () => Promise<{ id: string; nome: string }[]>;
  /** Tira do mapa um produtor criado por pedido; `do_arquivo` = esse sai pelo arquivo local. */
  removerProdutor: (id: string) => Promise<'removido' | 'do_arquivo' | 'nao_encontrado'>;
};

// Os dados vêm do script de importação, que já validou cada produtor.
const comoProdutor = (dados: unknown) => dados as Producer;

/** Itens publicados por produtor, na ordem de exibição. */
async function catalogosDe(db: Database['db'], ids: readonly string[]) {
  const porProdutor = new Map<string, ProducerItem[]>();
  if (ids.length === 0) return porProdutor;
  const linhas = await db
    .select()
    .from(itensCatalogo)
    .where(inArray(itensCatalogo.produtorId, [...ids]))
    .orderBy(asc(itensCatalogo.ordem), asc(itensCatalogo.criadoEm));
  for (const l of linhas) {
    const lista = porProdutor.get(l.produtorId) ?? [];
    lista.push(paraItemPublico(l as LinhaItem));
    porProdutor.set(l.produtorId, lista);
  }
  return porProdutor;
}

export function criarRepositorioProdutoresPg(
  db: Database['db'],
): RepositorioProdutores & AdminProdutores {
  return {
    async listar() {
      // Ordena no JS: o nome está dentro do JSON, e o localeCompare segue a ordem do português.
      const linhas = await db.select().from(produtores);
      const catalogos = await catalogosDe(
        db,
        linhas.map((l) => l.id),
      );
      return linhas
        .map((l) => comCatalogo(comoProdutor(l.dados), catalogos.get(l.id) ?? []))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    },

    async buscar(id) {
      const [linha] = await db.select().from(produtores).where(eq(produtores.id, id));
      if (!linha) return null;
      const catalogos = await catalogosDe(db, [id]);
      return comCatalogo(comoProdutor(linha.dados), catalogos.get(id) ?? []);
    },

    async foto(id) {
      // Só as publicadas: a foto que o produtor mandou pelo app espera a aprovação.
      const [linha] = await db
        .select({ bytes: fotosProdutor.bytes })
        .from(fotosProdutor)
        .where(and(eq(fotosProdutor.id, id), eq(fotosProdutor.publica, true)));
      return linha?.bytes ?? null;
    },

    async criarPedido(pedido, usuarioId) {
      const [linha] = await db
        .insert(pedidosProdutor)
        .values({ dados: pedido, usuarioId, criadoEm: new Date() })
        .returning({ id: pedidosProdutor.id });
      return linha!.id;
    },

    async substituir(lista, fotos = new Map(), catalogos = new Map()) {
      const agora = new Date();
      return db.transaction(async (tx) => {
        for (const [id, bytes] of fotos) {
          // Mesmo id = mesmo conteúdo. Se o produtor já tinha mandado a mesma foto pelo app, a
          // importação do autor vale como aprovação.
          await tx
            .insert(fotosProdutor)
            .values({ id, bytes, criadoEm: agora })
            .onConflictDoUpdate({ target: fotosProdutor.id, set: { publica: true } });
        }

        // Quem veio de um pedido aprovado não está no arquivo e fica como está.
        const ids = lista.map((p) => p.id);
        const doArquivo = eq(produtores.origem, 'arquivo');
        await tx
          .delete(produtores)
          .where(ids.length > 0 ? and(doArquivo, notInArray(produtores.id, ids)) : doArquivo);
        for (const p of lista) {
          // Mesmo id de um produtor de pedido: o arquivo passa a valer para ele.
          await tx
            .insert(produtores)
            .values({ id: p.id, dados: p, origem: 'arquivo', atualizadoEm: agora })
            .onConflictDoUpdate({
              target: produtores.id,
              set: { dados: p, origem: 'arquivo', atualizadoEm: agora },
            });
        }

        const comConta = new Set(
          (await tx.select({ id: contasProdutor.produtorId }).from(contasProdutor)).map(
            (c) => c.id,
          ),
        );
        const ignorados: string[] = [];
        for (const [produtorId, itens] of catalogos) {
          if (comConta.has(produtorId)) {
            ignorados.push(produtorId);
            continue;
          }
          await tx.delete(itensCatalogo).where(eq(itensCatalogo.produtorId, produtorId));
          for (const [ordem, item] of itens.entries()) {
            await tx.insert(itensCatalogo).values({
              produtorId,
              nome: item.nome,
              descricao: item.descricao ?? null,
              precoCentavos: item.preco?.centavos ?? null,
              unidade: item.preco?.unidade ?? null,
              foto: item.foto ? { ...item.foto } : null,
              ordem,
              criadoEm: agora,
            });
          }
        }

        // Fotos sem uso: nem na importação, nem num item, nem numa proposta. As enviadas pelo
        // app há menos de um dia ficam (o produtor pode estar no meio do cadastro do item).
        const usadas = [...fotos.keys()];
        await tx
          .delete(fotosProdutor)
          .where(
            and(
              usadas.length > 0 ? notInArray(fotosProdutor.id, usadas) : undefined,
              sql`not exists (select 1 from ${itensCatalogo} where ${itensCatalogo.foto}->>'id' = ${fotosProdutor.id})`,
              sql`not exists (select 1 from ${propostasItem} where ${propostasItem.foto}->>'id' = ${fotosProdutor.id})`,
              sql`(${fotosProdutor.publica} or ${fotosProdutor.criadoEm} < now() - interval '1 day')`,
            ),
          );
        return { ignorados };
      });
    },

    async pedidosPendentes() {
      const linhas = await db
        .select()
        .from(pedidosProdutor)
        .where(eq(pedidosProdutor.status, 'pendente'))
        .orderBy(asc(pedidosProdutor.criadoEm));
      return linhas.map((l) => ({ ...l, dados: l.dados as ProducerRequest }));
    },

    async aprovarPedido(id) {
      if (!ehUuid(id)) return { ok: false, motivo: 'nao_encontrado' };
      return db.transaction(async (tx): Promise<ResultadoAprovacao> => {
        const [pedido] = await tx
          .select()
          .from(pedidosProdutor)
          .where(and(eq(pedidosProdutor.id, id), eq(pedidosProdutor.status, 'pendente')))
          .for('update');
        if (!pedido) return { ok: false, motivo: 'nao_encontrado' };

        const existentes = new Set(
          (await tx.select({ id: produtores.id }).from(produtores)).map((p) => p.id),
        );
        const dados = pedido.dados as ProducerRequest;
        const produtor = produtorDoPedido(
          dados,
          idDoProdutor(dados.nome, existentes),
          pedido.criadoEm,
        );
        if (!produtor) return { ok: false, motivo: 'sem_local' };

        await tx
          .insert(produtores)
          .values({ id: produtor.id, dados: produtor, origem: 'pedido', atualizadoEm: new Date() });
        await tx
          .update(pedidosProdutor)
          .set({ status: 'aprovado' })
          .where(eq(pedidosProdutor.id, id));

        // Quem pediu estando logado já sai daqui cuidando do catálogo, sem código de convite.
        if (!pedido.usuarioId) return { ok: true, produtor, conta: 'sem_conta' };
        const [jaProdutor] = await tx
          .select()
          .from(contasProdutor)
          .where(eq(contasProdutor.usuarioId, pedido.usuarioId));
        if (jaProdutor) return { ok: true, produtor, conta: 'outro_produtor' };
        await tx
          .insert(contasProdutor)
          .values({ usuarioId: pedido.usuarioId, produtorId: produtor.id, criadoEm: new Date() });
        return { ok: true, produtor, conta: 'ligada' };
      });
    },

    async produtoresDePedido() {
      const linhas = await db
        .select({ id: produtores.id, dados: produtores.dados })
        .from(produtores)
        .where(eq(produtores.origem, 'pedido'));
      return linhas.map((l) => ({ id: l.id, nome: comoProdutor(l.dados).nome }));
    },

    async removerProdutor(id) {
      const [linha] = await db
        .select({ origem: produtores.origem })
        .from(produtores)
        .where(eq(produtores.id, id));
      if (!linha) return 'nao_encontrado';
      if (linha.origem !== 'pedido') return 'do_arquivo';
      // Catálogo, propostas e conta do produtor saem junto (on delete cascade).
      await db.delete(produtores).where(eq(produtores.id, id));
      return 'removido';
    },

    async recusarPedido(id) {
      if (!ehUuid(id)) return false;
      const r = await db
        .delete(pedidosProdutor)
        .where(eq(pedidosProdutor.id, id))
        .returning({ id: pedidosProdutor.id });
      return r.length > 0;
    },
  };
}
