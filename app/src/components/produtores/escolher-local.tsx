import type { ProducerCategory } from '@nutriscan/shared';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView from 'react-native-maps';

import { Botao } from '@/components/ui/botao';
import { Texto } from '@/components/ui/texto';
import { pedirLocalizacao, type Posicao, useLocalizacao } from '@/lib/localizacao';
import { REGIAO_INICIAL, TEM_MAPA } from '@/lib/mapa';
import { cores, espaco } from '@/theme/tokens';

import { IconeCategoria } from './icone-categoria';

type Props = {
  valor: Posicao | null;
  onMudar: (p: Posicao) => void;
  /** Ícone do pino: a primeira categoria escolhida no formulário. */
  categoria: ProducerCategory;
};

/** Zoom de bairro (~1 km na tela): dá para acertar a feira ou a entrada do sítio. */
const PERTO = { latitudeDelta: 0.01, longitudeDelta: 0.01 };

/**
 * O produtor arrasta o mapa até o pino (fixo no centro) ficar no local de venda. Começa na
 * posição atual dele, se o app tiver a permissão. O ponto só vale depois de ele mexer no mapa ou
 * de o mapa centralizar na posição dele: sem isso, o pino ficaria no centro da região padrão.
 */
export function EscolherLocal({ valor, onMudar, categoria }: Props) {
  const localizacao = useLocalizacao();
  const usuario = localizacao.status === 'ok' ? localizacao.posicao : null;
  const mapa = useRef<MapView>(null);
  const [mapaPronto, setMapaPronto] = useState(false);
  // O Apple Maps não diz se o movimento foi do dedo (isGesture é só do Google Maps): o toque
  // no mapa liga esta marca.
  const ativo = useRef(false);
  const centrou = useRef(false);

  useEffect(() => {
    void pedirLocalizacao();
  }, []);

  useEffect(() => {
    if (!TEM_MAPA || !usuario || !mapaPronto || centrou.current || valor) return;
    centrou.current = true;
    ativo.current = true;
    mapa.current?.animateToRegion({ ...usuario, ...PERTO }, 400);
    onMudar(usuario);
  }, [usuario, mapaPronto, valor, onMudar]);

  if (!TEM_MAPA) {
    // Android sem a chave do Google Maps: só a posição atual.
    return (
      <View style={{ gap: 8 }}>
        <Botao
          titulo={valor ? 'Posição marcada ✓' : 'Usar minha localização atual'}
          variante="secundario"
          onPress={() => {
            if (usuario) onMudar(usuario);
            else void pedirLocalizacao();
          }}
        />
        <Texto variante="legenda">
          {localizacao.status === 'negada'
            ? 'Sem permissão de localização: libere nos ajustes do celular.'
            : 'Use estando no local de venda.'}
        </Texto>
      </View>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      <View style={estilos.moldura} onTouchStart={() => (ativo.current = true)}>
        <MapView
          ref={mapa}
          style={StyleSheet.absoluteFill}
          initialRegion={valor ? { ...valor, ...PERTO } : REGIAO_INICIAL}
          onMapReady={() => setMapaPronto(true)}
          onRegionChangeComplete={(r) => {
            if (ativo.current) onMudar({ latitude: r.latitude, longitude: r.longitude });
          }}
          showsUserLocation={usuario !== null}
          showsPointsOfInterests={false}
          toolbarEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          accessibilityLabel="Mapa para marcar o local de venda"
        />
        {/* O pino fica parado no centro; quem se move é o mapa. A ponta marca o ponto. */}
        <View style={estilos.centro} pointerEvents="none">
          <View style={estilos.pino}>
            <View style={estilos.sombra} />
            <IconeCategoria categoria={categoria} tamanho={32} />
          </View>
          <View style={estilos.haste} />
          <View style={estilos.ponta} />
        </View>
      </View>
      <Texto variante="legenda">
        {valor
          ? 'Ponto marcado. Arraste o mapa para ajustar.'
          : 'Arraste o mapa até o pino ficar no local de venda.'}
      </Texto>
    </View>
  );
}

const ICONE = 32;
const HASTE = 10;
const PONTA = 6;

const estilos = StyleSheet.create({
  moldura: {
    height: 240,
    borderWidth: espaco.borda,
    borderColor: cores.tinta,
    overflow: 'hidden',
  },
  // A ponta do pino no centro exato do mapa: o bloco sobe metade da própria altura.
  centro: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    alignItems: 'center',
    width: ICONE + 3,
    marginLeft: -(ICONE + 3) / 2,
    marginTop: -(ICONE + 3 + HASTE + PONTA / 2),
  },
  pino: { width: ICONE + 3, height: ICONE + 3 },
  sombra: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: ICONE,
    height: ICONE,
    backgroundColor: cores.tinta,
  },
  haste: { width: 2, height: HASTE, backgroundColor: cores.tinta },
  ponta: { width: PONTA, height: PONTA, backgroundColor: cores.tinta },
});
