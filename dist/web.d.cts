import { T as TmsClient } from './client-B6H5IlWp.cjs';
import { T as TmsClientOptions } from './types-CJZQnKgg.cjs';
export { TmsProvider, useTmsClient, useTranslationOTA } from './react.cjs';
import 'react';

/**
 * Tarayıcı tarafı: SSR ile basılan sözlüğü devralır, ardından arka planda
 * en güncel sürümü çekerek sayfayı yeniden yüklemeden tazeler.
 */

interface WebClientOptions extends Omit<TmsClientOptions, 'storage' | 'bundledTranslations'> {
    /** SSR sırasında basılan sözlük — ilk render'da ağ beklemeden kullanılır. */
    initialDictionary?: Record<string, unknown>;
}
declare function createWebTmsClient(options: WebClientOptions): TmsClient;

export { type WebClientOptions, createWebTmsClient };
