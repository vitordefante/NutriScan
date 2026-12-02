import type { Producer, ProducerRequest } from '@nutriscan/shared';

import { paraPublicar, produtorLocalSchema } from './produtores.schema.js';

/**
 * Do pedido "Quero aparecer no mapa" ao produtor publicado. Funções puras: o repositório lê o
 * pedido, chama `produtorDoPedido` e grava o resultado.
 */

/** "Sítio São João" → "sitio-sao-joao"; com sufixo (-2, -3…) se o id já existe. */
export function idDoProdutor(nome: string, existentes: ReadonlySet<string>): string {
  const base =
    nome
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
      .replace(/-+$/, '') || 'produtor';
  let id = base;
  for (let n = 2; existentes.has(id); n++) id = `${base}-${n}`;
  return id;
}

/** "Alface, couve e ovos caipira" → ["Alface", "couve", "ovos caipira"] (até 30, de até 60 letras). */
export function listaDeProdutos(texto: string): string[] {
  return texto
    .split(/[,;\n]|\s+e\s+/)
    .map((p) => p.trim().replace(/\.$/, '').slice(0, 60).trim())
    .filter((p) => p !== '')
    .slice(0, 30);
}

/**
 * O produtor que o pedido vira quando o autor aprova. Passa pelas mesmas regras do arquivo local
 * (`produtorLocalSchema` + `paraPublicar`): posição aproximada arredondada, contato obrigatório.
 * A mensagem do formulário é para o autor e não é publicada. null = pedido de uma versão antiga do
 * app, sem o local marcado no mapa.
 */
export function produtorDoPedido(
  pedido: ProducerRequest,
  id: string,
  enviadoEm: Date,
): Producer | null {
  if (!pedido.localVenda) return null;
  const local = produtorLocalSchema.parse({
    id,
    nome: pedido.nome,
    categorias: pedido.categorias,
    produtos: listaDeProdutos(pedido.produtos),
    contato: {
      whatsapp: pedido.whatsapp,
      ...(pedido.instagram && { instagram: pedido.instagram }),
    },
    locais: [pedido.localVenda],
    autorizacao: { publicar: true, data: enviadoEm.toISOString().slice(0, 10) },
  });
  return paraPublicar(local);
}
