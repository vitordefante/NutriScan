/**
 * Pedidos do formulário "Quero aparecer no mapa". Ver docs/produtores.md.
 *
 *   npm run produtores:pedidos                    mostra cada pedido e pergunta: aprovar, recusar, pular
 *   npm run produtores:pedidos -- aprovar <id>    cria o produtor com os dados do pedido
 *   npm run produtores:pedidos -- recusar <id>    apaga o pedido
 *   npm run produtores:pedidos -- remover [<id>]  tira do mapa um produtor que veio de pedido
 *
 * `npm run producao:pedidos` faz o mesmo no banco de produção (usa o api/.env.producao).
 */
import { createInterface } from 'node:readline/promises';

import { createDb } from '../db/client.js';
import {
  criarRepositorioProdutoresPg,
  type Pedido,
  type ResultadoAprovacao,
} from '../modules/produtores/produtores.repository.js';

const [acao, id] = process.argv.slice(2);
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL não definida (confira o api/.env).');
  process.exit(1);
}
const ACOES = ['aprovar', 'recusar', 'remover', 'listar'];
if (acao && (!ACOES.includes(acao) || (['aprovar', 'recusar'].includes(acao) && !id))) {
  console.error(
    'Uso: npm run produtores:pedidos [-- aprovar <id> | -- recusar <id> | -- remover [<id>] | -- listar]',
  );
  process.exit(1);
}

const banco = createDb(url, { onConnectionError: (err) => console.error(err) });
const repo = criarRepositorioProdutoresPg(banco.db);

function mostrar({ id, dados: d, criadoEm }: Pedido) {
  console.log(`\n${d.nome}  (enviado em ${criadoEm.toLocaleString('pt-BR')})`);
  console.log(`  Categorias: ${d.categorias.join(', ')}`);
  console.log(`  Vende: ${d.produtos}`);
  const l = d.localVenda;
  if (l) {
    const nome = l.nome ? `${l.nome}, ` : '';
    console.log(`  Onde: ${nome}${l.cidade} (${l.tipo}, posição ${l.precisao})`);
    console.log(`  No mapa: https://maps.apple.com/?ll=${l.latitude},${l.longitude}`);
  } else {
    console.log(`  Onde: ${d.local ?? '—'} (sem ponto no mapa: versão antiga do app)`);
  }
  console.log(`  WhatsApp: ${d.whatsapp}${d.instagram ? `  Instagram: @${d.instagram}` : ''}`);
  if (d.mensagem) console.log(`  Mensagem: ${d.mensagem}`);
  console.log(`  id: ${id}`);
}

function relatarAprovacao(r: ResultadoAprovacao) {
  if (r.ok) {
    console.log(`Aprovado: "${r.produtor.nome}" já está no mapa (id ${r.produtor.id}).`);
  } else if (r.motivo === 'sem_local') {
    console.log(
      'Esse pedido não tem o ponto no mapa (foi enviado por uma versão antiga do app). ' +
        'Peça para o produtor enviar de novo pelo app atualizado, ou cadastre pelo arquivo local.',
    );
  } else {
    console.log('Pedido não encontrado (ou já foi aprovado).');
  }
  return r.ok;
}

/** Sem argumentos, no terminal: um pedido por vez. */
async function conferirUmPorUm(pendentes: Pedido[]) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (const pedido of pendentes) {
      mostrar(pedido);
      const r = (await rl.question('\n[a]provar, [r]ecusar ou [p]ular? ')).trim().toLowerCase();
      if (r === 'a') {
        relatarAprovacao(await repo.aprovarPedido(pedido.id));
      } else if (r === 'r') {
        const certeza = await rl.question('Recusar apaga o pedido. Confirma? [s/n] ');
        if (certeza.trim().toLowerCase() === 's') {
          await repo.recusarPedido(pedido.id);
          console.log('Pedido recusado e apagado.');
        }
      } else {
        console.log('Pulado (continua pendente).');
      }
    }
  } finally {
    rl.close();
  }
}

try {
  if (acao === 'aprovar') {
    process.exitCode = relatarAprovacao(await repo.aprovarPedido(id!)) ? 0 : 1;
  } else if (acao === 'recusar') {
    const ok = await repo.recusarPedido(id!);
    console.log(ok ? 'Pedido recusado e apagado.' : 'Pedido não encontrado.');
    process.exitCode = ok ? 0 : 1;
  } else if (acao === 'remover') {
    if (!id) {
      const lista = await repo.produtoresDePedido();
      if (lista.length === 0) console.log('Nenhum produtor veio de pedido.');
      for (const p of lista) console.log(`${p.id}  ${p.nome}`);
      if (lista.length > 0) console.log('\nPara tirar do mapa: -- remover <id>');
    } else {
      const r = await repo.removerProdutor(id);
      console.log(
        r === 'removido'
          ? 'Produtor tirado do mapa.'
          : r === 'do_arquivo'
            ? 'Esse produtor veio do arquivo local: apague o bloco dele no produtores.local.json e rode a importação.'
            : 'Produtor não encontrado.',
      );
      process.exitCode = r === 'removido' ? 0 : 1;
    }
  } else {
    const pendentes = await repo.pedidosPendentes();
    if (pendentes.length === 0) console.log('Nenhum pedido pendente.');
    else if (acao !== 'listar' && process.stdin.isTTY) await conferirUmPorUm(pendentes);
    else for (const p of pendentes) mostrar(p);
  }
} finally {
  await banco.close();
}
