import type { ProducerCategory, ProducerPlace } from '@nutriscan/shared';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { EscolherLocal } from '@/components/produtores/escolher-local';
import { Aviso } from '@/components/ui/aviso';
import { Botao } from '@/components/ui/botao';
import { CabecalhoTela } from '@/components/ui/cabecalho-tela';
import { CampoTexto } from '@/components/ui/campo-texto';
import { IconePixel } from '@/components/ui/icone-pixel';
import { Tela } from '@/components/ui/tela';
import { Texto } from '@/components/ui/texto';
import { usePedidoProdutor } from '@/hooks/use-pedido-produtor';
import { CATEGORIAS, NOME_CATEGORIA, TIPO_LOCAL } from '@/lib/categorias-produtor';
import { cores, espaco, fontes } from '@/theme/tokens';

/** "Quero aparecer no mapa": pedido do produtor, conferido pelo autor antes de publicar. */
export default function TelaQueroAparecer() {
  const f = usePedidoProdutor();

  return (
    <Tela>
      <CabecalhoTela titulo="QUERO APARECER" onVoltar={() => router.back()} />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={estilos.conteudo}
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="never"
        >
          {f.enviado ? (
            <>
              <Texto variante="titulo">Pedido enviado</Texto>
              <Texto>
                Obrigado! Antes de aparecer no mapa, o pedido é conferido (por visita ou pelo
                WhatsApp informado). Nada é publicado sem essa conferência.
              </Texto>
              <Texto>
                {f.emailDaConta
                  ? 'Depois da aprovação, cadastre seus produtos em Perfil → Meu catálogo, com esta mesma conta.'
                  : 'Depois da aprovação, você recebe pelo WhatsApp um código para cadastrar seus produtos no app.'}
              </Texto>
              <Botao titulo="Voltar ao mapa" onPress={() => router.back()} />
            </>
          ) : (
            <Formulario f={f} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Tela>
  );
}

function Formulario({ f }: { f: ReturnType<typeof usePedidoProdutor> }) {
  return (
    <>
      <View style={{ gap: 8 }}>
        <Texto variante="titulo">Venda direto para quem está perto</Texto>
        <Texto variante="apoio">
          O mapa mostra produtores rurais da região. Preencha e o pedido vai para conferência.
        </Texto>
      </View>

      <ContaDoPedido email={f.emailDaConta} />

      <CampoTexto
        rotulo="Nome do sítio, marca ou produtor"
        value={f.campos.nome}
        onChangeText={f.set.setNome}
        maxLength={120}
        returnKeyType="next"
      />

      <View style={{ gap: 8 }}>
        <Texto variante="apoio" style={estilos.rotulo}>
          O que você produz (uma ou mais)
        </Texto>
        <View style={estilos.categorias}>
          {CATEGORIAS.map((c) => (
            <OpcaoCategoria
              key={c}
              categoria={c}
              ativa={f.categorias.includes(c)}
              onPress={() => f.alternarCategoria(c)}
            />
          ))}
        </View>
      </View>

      <CampoTexto
        rotulo="Produtos"
        placeholder="Ex.: alface, couve, ovos caipira"
        value={f.campos.produtos}
        onChangeText={f.set.setProdutos}
        maxLength={300}
      />
      <OndeVende f={f} />

      <CampoTexto
        rotulo="WhatsApp com DDD"
        placeholder="(47) 99999-9999"
        value={f.campos.whatsapp}
        onChangeText={f.set.setWhatsapp}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        maxLength={20}
      />
      <CampoTexto
        rotulo="Instagram (opcional)"
        placeholder="@seuperfil"
        value={f.campos.instagram}
        onChangeText={f.set.setInstagram}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={31}
      />
      <CampoTexto
        rotulo="Algo mais? (opcional)"
        placeholder="Ex.: entrego no centro às sextas"
        value={f.campos.mensagem}
        onChangeText={f.set.setMensagem}
        maxLength={500}
        multiline
        style={{ height: 96, paddingTop: 12, textAlignVertical: 'top' }}
      />

      <Marcar marcado={f.autoriza} onMudar={f.setAutoriza}>
        Autorizo publicar no mapa o nome, os produtos, o local de venda e os contatos acima. Posso
        pedir para sair do mapa quando quiser.
      </Marcar>

      {f.aviso && <Aviso>{f.aviso}</Aviso>}

      <Botao
        titulo={f.enviando ? 'Enviando…' : 'Enviar pedido'}
        onPress={() => void f.enviar()}
        desabilitado={!f.pronto || f.enviando}
      />
    </>
  );
}

const TIPOS = Object.keys(TIPO_LOCAL) as ProducerPlace['tipo'][];

const EXEMPLO_NOME: Record<ProducerPlace['tipo'], string> = {
  feira: 'Ex.: Feira do Centro',
  loja: 'Ex.: Empório da Vila',
  propriedade: 'Ex.: Sítio Boa Vista',
};

/** Onde vende: o tipo de local, o nome, a cidade e o ponto no mapa (vira o pino do produtor). */
function OndeVende({ f }: { f: ReturnType<typeof usePedidoProdutor> }) {
  const { tipo, setTipo, posicao, setPosicao, aproximada, setAproximada } = f.local;
  return (
    <>
      <View style={{ gap: 8 }}>
        <Texto variante="apoio" style={estilos.rotulo}>
          Onde vende
        </Texto>
        <View style={estilos.categorias}>
          {TIPOS.map((t) => (
            <Opcao key={t} titulo={TIPO_LOCAL[t]} ativa={tipo === t} onPress={() => setTipo(t)} />
          ))}
        </View>
      </View>
      <CampoTexto
        rotulo="Nome do local (opcional)"
        placeholder={EXEMPLO_NOME[tipo ?? 'feira']}
        value={f.campos.nomeLocal}
        onChangeText={f.set.setNomeLocal}
        maxLength={120}
      />
      <CampoTexto
        rotulo="Cidade"
        placeholder="Ex.: Jaraguá do Sul"
        value={f.campos.cidade}
        onChangeText={f.set.setCidade}
        maxLength={80}
        textContentType="addressCity"
      />
      <EscolherLocal
        valor={posicao}
        onMudar={setPosicao}
        categoria={f.categorias[0] ?? 'hortalicas'}
      />
      <Marcar marcado={aproximada} onMudar={setAproximada}>
        Mostrar só a região (~1 km), não o ponto exato. Recomendado quando o local é a sua casa.
      </Marcar>
    </>
  );
}

/**
 * Com conta, o pedido vai ligado a ela: depois da aprovação, o produtor cadastra os produtos sem
 * código de convite. Sem conta, o convite chega pelo WhatsApp.
 */
function ContaDoPedido({ email }: { email: string | null }) {
  if (email) {
    return (
      <Texto variante="apoio">
        Você está na conta <Texto style={estilos.destaque}>{email}</Texto>. Quando o pedido for
        aprovado, é por ela que você vai cadastrar seus produtos.
      </Texto>
    );
  }
  return (
    <View style={{ gap: 6 }}>
      <Texto variante="apoio">
        Não precisa de conta. Com conta, depois da aprovação você já cadastra seus produtos (foto e
        preço) por ela; sem conta, recebe um código pelo WhatsApp.
      </Texto>
      <Pressable onPress={() => router.push('/perfil')} accessibilityRole="link" hitSlop={8}>
        <Texto style={estilos.link}>Entrar ou criar conta</Texto>
      </Pressable>
    </View>
  );
}

/** Caixa de marcar com o texto ao lado. */
function Marcar({
  marcado,
  onMudar,
  children,
}: {
  marcado: boolean;
  onMudar: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      onPress={() => onMudar(!marcado)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcado }}
      style={estilos.autorizacao}
    >
      <View style={[estilos.caixa, marcado && { backgroundColor: cores.tinta }]}>
        {marcado && <Texto style={estilos.marca}>✓</Texto>}
      </View>
      <Texto style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>{children}</Texto>
    </Pressable>
  );
}

/** Opção de escolha única (tipo de local), no mesmo estilo das categorias. */
function Opcao({
  titulo,
  ativa,
  onPress,
}: {
  titulo: string;
  ativa: boolean;
  onPress: () => void;
}) {
  const cor = ativa ? cores.papel : cores.tinta;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: ativa }}
      style={[estilos.opcao, { backgroundColor: ativa ? cores.tinta : cores.papel }]}
    >
      <Texto style={[estilos.textoOpcao, { color: cor }]}>{titulo}</Texto>
    </Pressable>
  );
}

function OpcaoCategoria({
  categoria,
  ativa,
  onPress,
}: {
  categoria: ProducerCategory;
  ativa: boolean;
  onPress: () => void;
}) {
  const cor = ativa ? cores.papel : cores.tinta;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: ativa }}
      accessibilityLabel={NOME_CATEGORIA[categoria]}
      style={[estilos.opcao, { backgroundColor: ativa ? cores.tinta : cores.papel }]}
    >
      <IconePixel nome={categoria} escala={1} cor={cor} />
      <Texto style={[estilos.textoOpcao, { color: cor }]}>{NOME_CATEGORIA[categoria]}</Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  conteudo: { padding: espaco.margemTela, paddingTop: 8, gap: 18, paddingBottom: 48 },
  rotulo: { fontFamily: fontes.textoMedio, color: cores.tinta },
  categorias: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 10,
    borderWidth: espaco.borda,
    borderColor: cores.tinta,
  },
  textoOpcao: { fontFamily: fontes.textoMedio, fontSize: 14 },
  autorizacao: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  caixa: {
    width: 26,
    height: 26,
    borderWidth: espaco.borda,
    borderColor: cores.tinta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destaque: { fontFamily: fontes.textoMedio, color: cores.tinta },
  link: { fontFamily: fontes.textoNegrito, fontSize: 14, textDecorationLine: 'underline' },
  marca: { color: cores.papel, fontFamily: fontes.textoNegrito, fontSize: 16, lineHeight: 18 },
});
