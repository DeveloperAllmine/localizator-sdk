'use client';

/**
 * Tarayıcı tarafı: SSR ile basılan sözlüğü devralır, ardından arka planda
 * en güncel sürümü çekerek sayfayı yeniden yüklemeden tazeler.
 */

import { TmsClient, createWebStorage, type TmsClientOptions } from './index';

export { TmsProvider, useTmsClient, useTranslationOTA } from './react';

export interface WebClientOptions extends Omit<TmsClientOptions, 'storage' | 'bundledTranslations'> {
  /** SSR sırasında basılan sözlük — ilk render'da ağ beklemeden kullanılır. */
  initialDictionary?: Record<string, unknown>;
}

export function createWebTmsClient(options: WebClientOptions): TmsClient {
  const { initialDictionary, initialLocale, ...rest } = options;

  return new TmsClient({
    ...rest,
    initialLocale,
    storage: createWebStorage(),
    bundledTranslations:
      initialDictionary && initialLocale ? { [initialLocale]: initialDictionary } : undefined,
  });
}
