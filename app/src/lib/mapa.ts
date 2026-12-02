import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * No iOS o mapa é o Apple Maps. No Android é o Google Maps, que fecha o app se o build não tiver
 * a chave (android.config.googleMaps.apiKey): sem ela, as telas não mostram o mapa.
 */
export const TEM_MAPA =
  Platform.OS === 'ios' || Boolean(Constants.expoConfig?.android?.config?.googleMaps?.apiKey);

/** Região inicial dos mapas: Jaraguá do Sul, onde estão os produtores. */
export const REGIAO_INICIAL = {
  latitude: -26.4853,
  longitude: -49.0714,
  latitudeDelta: 0.3,
  longitudeDelta: 0.3,
};
