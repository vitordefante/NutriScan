import type { ProducerCategory, ProducerPlace } from '@nutriscan/shared';
import { useCallback, useState } from 'react';

import type { Posicao } from '@/lib/localizacao';
import { useSessao } from '@/lib/sessao';

import { ErroApi } from '@/services/api';
import { enviarPedido } from '@/services/api-produtores';

/** Erros cuja mensagem da API já é a certa para mostrar. */
const MENSAGEM_DA_API = new Set(['dados_invalidos', 'muitas_tentativas']);

/** Só dígitos; com DDD são 10 ou 11 (a API acrescenta o 55). */
const digitos = (s: string) => s.replace(/\D/g, '');

/** Formulário "Quero aparecer no mapa". */
export function usePedidoProdutor() {
  // Logado: a conta vai junto e, quando o pedido for aprovado, já cuida do catálogo.
  const sessao = useSessao();
  const conta = sessao.status === 'conectado' ? sessao : null;
  const [nome, setNome] = useState('');
  const [categorias, setCategorias] = useState<ProducerCategory[]>([]);
  const [produtos, setProdutos] = useState('');
  // Onde vende: o tipo, o nome (opcional), a cidade e o ponto marcado no mapa.
  const [tipoLocal, setTipoLocalBruto] = useState<ProducerPlace['tipo'] | null>(null);
  const [nomeLocal, setNomeLocal] = useState('');
  const [cidade, setCidade] = useState('');
  const [posicao, setPosicaoBruta] = useState<Posicao | null>(null);
  const [aproximada, setAproximada] = useState(false);
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [autoriza, setAutoriza] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const pronto =
    nome.trim() !== '' &&
    categorias.length > 0 &&
    produtos.trim() !== '' &&
    tipoLocal !== null &&
    cidade.trim() !== '' &&
    posicao !== null &&
    digitos(whatsapp).length >= 10 &&
    autoriza;

  /** Na propriedade, a posição aproximada já vem marcada (é a casa do produtor). */
  function setTipoLocal(tipo: ProducerPlace['tipo']) {
    setTipoLocalBruto(tipo);
    setAproximada(tipo === 'propriedade');
  }

  // Estável: o mapa chama a cada movimento e usa a função num efeito.
  const setPosicao = useCallback((p: Posicao) => setPosicaoBruta(p), []);

  function alternarCategoria(c: ProducerCategory) {
    setCategorias((atual) => (atual.includes(c) ? atual.filter((x) => x !== c) : [...atual, c]));
  }

  async function enviar() {
    if (!pronto || enviando || !tipoLocal || !posicao) return;
    setAviso(null);
    setEnviando(true);
    try {
      await enviarPedido(
        {
          nome: nome.trim(),
          categorias,
          produtos: produtos.trim(),
          localVenda: {
            tipo: tipoLocal,
            ...(nomeLocal.trim() && { nome: nomeLocal.trim() }),
            cidade: cidade.trim(),
            latitude: posicao.latitude,
            longitude: posicao.longitude,
            precisao: aproximada ? 'aproximada' : 'exata',
          },
          whatsapp: digitos(whatsapp),
          ...(instagram.trim() && { instagram: instagram.trim() }),
          ...(mensagem.trim() && { mensagem: mensagem.trim() }),
          autorizaPublicar: true,
        },
        conta?.token,
      );
      setEnviado(true);
    } catch (err) {
      setAviso(
        err instanceof ErroApi && MENSAGEM_DA_API.has(err.tipo)
          ? err.message
          : 'Não foi possível enviar agora. Confira a conexão e tente de novo.',
      );
    } finally {
      setEnviando(false);
    }
  }

  return {
    campos: { nome, produtos, nomeLocal, cidade, whatsapp, instagram, mensagem },
    set: { setNome, setProdutos, setNomeLocal, setCidade, setWhatsapp, setInstagram, setMensagem },
    local: {
      tipo: tipoLocal,
      setTipo: setTipoLocal,
      posicao,
      setPosicao,
      aproximada,
      setAproximada,
    },
    /** E-mail da conta logada (o pedido vai ligado a ela), ou null. */
    emailDaConta: conta?.usuario.email ?? null,
    categorias,
    alternarCategoria,
    autoriza,
    setAutoriza,
    pronto,
    enviando,
    enviado,
    aviso,
    enviar,
  };
}
