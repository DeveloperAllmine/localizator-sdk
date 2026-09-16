/**
 * React Native OTA SDK.
 *
 * Kurulum:
 *   1. `react-native-mmkv` paketini uygulamanıza ekleyin.
 *   2. Aşağıdaki gibi istemciyi oluşturup uygulamayı TmsProvider ile sarın.
 *
 * ```tsx
 * import { MMKV } from 'react-native-mmkv';
 * import { createNativeTmsClient, TmsProvider, useTranslationOTA } from 'localizator-sdk/react-native';
 * import tr from './assets/locales/tr.json';
 * import en from './assets/locales/en.json';
 *
 * const client = createNativeTmsClient({
 *   mmkv: new MMKV({ id: 'tms-translations' }),
 *   publicKey: 'UYGULAMA_PUBLIC_KEY',
 *   manifestUrl: 'https://api.tms.domain.com/api/v1/ota/manifest',
 *   bundledTranslations: { tr, en },
 * });
 *
 * export default function App() {
 *   return (
 *     <TmsProvider client={client}>
 *       <Root />
 *     </TmsProvider>
 *   );
 * }
 *
 * function Root() {
 *   const { t, locale, setLocale, supportedLocales } = useTranslationOTA();
 *   return <Text>{t('auth.login.greeting', { userName: 'Deniz' })}</Text>;
 * }
 * ```
 */

import {
  TmsClient,
  createMmkvStorage,
  createMemoryStorage,
  type TmsClientOptions,
} from './index';

export * from './index';
export { TmsProvider, useTmsClient, useTranslationOTA } from './react';

/** `react-native-mmkv` örneğinin SDK'nın beklediği yüzeyi. */
export interface MmkvLike {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
}

/**
 * MMKV destekli istemci kurar.
 * `mmkv` verilmezse bellek içi depoya düşer (uygulama kapanınca cache kaybolur).
 */
export function createNativeTmsClient(
  options: Omit<TmsClientOptions, 'storage'> & { mmkv?: MmkvLike },
): TmsClient {
  const { mmkv, ...rest } = options;
  return new TmsClient({
    ...rest,
    storage: mmkv ? createMmkvStorage(mmkv) : createMemoryStorage(),
  });
}
