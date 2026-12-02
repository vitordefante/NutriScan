import type { ProducerRequest } from '@nutriscan/shared';
import { describe, expect, it } from 'vitest';

import { idDoProdutor, listaDeProdutos, produtorDoPedido } from './pedidos.js';
import { pedidoSchema } from './produtores.schema.js';

const pedido: ProducerRequest = {
  nome: 'Sítio São João',
  categorias: ['ovos', 'mel'],
  produtos: 'Ovos caipira, mel de laranjeira e própolis.',
  localVenda: {
    tipo: 'propriedade',
    cidade: 'Três Rios do Sul',
    latitude: -26.123456,
    longitude: -49.987654,
    precisao: 'aproximada',
  },
  whatsapp: '5547900000000',
  instagram: 'sitio_sj',
  mensagem: 'Entrego no centro às sextas',
  autorizaPublicar: true,
};
const enviadoEm = new Date('2026-12-02T19:07:12Z');

describe('id do produtor', () => {
  it('vem do nome, sem acento e em minúsculas', () => {
    expect(idDoProdutor('Sítio São João (Teste)', new Set())).toBe('sitio-sao-joao-teste');
  });

  it('ganha sufixo quando o id já existe', () => {
    const existentes = new Set(['sitio-sao-joao', 'sitio-sao-joao-2']);
    expect(idDoProdutor('Sítio São João', existentes)).toBe('sitio-sao-joao-3');
  });

  it('nome só com símbolos vira "produtor"', () => {
    expect(idDoProdutor('***', new Set())).toBe('produtor');
  });
});

describe('lista de produtos', () => {
  it('separa por vírgula, ponto e vírgula, quebra de linha e " e "', () => {
    expect(listaDeProdutos('Alface, couve e rúcula; ovos\nmel.')).toEqual([
      'Alface',
      'couve',
      'rúcula',
      'ovos',
      'mel',
    ]);
  });

  it('não corta palavras que têm "e" no meio', () => {
    expect(listaDeProdutos('Queijo colonial, leite')).toEqual(['Queijo colonial', 'leite']);
  });
});

describe('pedido aprovado vira produtor', () => {
  it('com o local marcado, o contato e a lista de produtos', () => {
    const p = produtorDoPedido(pedido, 'sitio-sao-joao', enviadoEm);
    expect(p).toEqual({
      id: 'sitio-sao-joao',
      nome: 'Sítio São João',
      categorias: ['ovos', 'mel'],
      produtos: ['Ovos caipira', 'mel de laranjeira', 'própolis'],
      contato: { whatsapp: '5547900000000', instagram: 'sitio_sj' },
      // Aproximada: a posição publicada é arredondada (~1 km).
      locais: [
        {
          tipo: 'propriedade',
          cidade: 'Três Rios do Sul',
          latitude: -26.12,
          longitude: -49.99,
          precisao: 'aproximada',
        },
      ],
    });
  });

  it('a mensagem do formulário é para o autor e não é publicada', () => {
    expect(JSON.stringify(produtorDoPedido(pedido, 'x', enviadoEm))).not.toContain('Entrego');
  });

  it('posição exata fica como foi marcada', () => {
    const exata = {
      ...pedido,
      localVenda: {
        ...pedido.localVenda!,
        tipo: 'feira' as const,
        nome: 'Feira do Centro',
        precisao: 'exata' as const,
      },
    };
    expect(produtorDoPedido(exata, 'x', enviadoEm)!.locais[0]).toMatchObject({
      nome: 'Feira do Centro',
      latitude: -26.123456,
      longitude: -49.987654,
    });
  });

  it('pedido de versão antiga do app (sem ponto no mapa): null', () => {
    const { localVenda: _, ...antigo } = pedido;
    expect(produtorDoPedido({ ...antigo, local: 'Feira do centro' }, 'x', enviadoEm)).toBeNull();
  });
});

describe('schema do pedido: local de venda', () => {
  const { localVenda, ...semLocal } = pedido;

  it('aceita o local marcado no mapa ou o texto das versões antigas', () => {
    expect(pedidoSchema.safeParse(pedido).success).toBe(true);
    expect(pedidoSchema.safeParse({ ...semLocal, local: 'Feira do centro' }).success).toBe(true);
  });

  it('recusa pedido sem local, ou com posição fora do mapa', () => {
    expect(pedidoSchema.safeParse(semLocal).success).toBe(false);
    const fora = { ...pedido, localVenda: { ...localVenda!, latitude: 120 } };
    expect(pedidoSchema.safeParse(fora).success).toBe(false);
  });
});
