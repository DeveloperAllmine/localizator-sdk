/**
 * Next.js sunucu tarafı (App Router / RSC) yardımcıları.
 *
 * Strateji: HTML zaten çevrilmiş basılır. Manifest ve bundle, Next'in `fetch`
 * cache'i ile çekilir; bundle dosyaları immutable olduğu için uzun süre
 * cache'lenebilir, manifest ise kısa `revalidate` ile tazelenir.
 *
 * ```tsx
 * // app/[locale]/layout.tsx
 * import { getTranslations } from 'localizator-sdk/server';
 *
 * export default async function Layout({ params }) {
 *   const { locale } = await params;
 *   const { t, dictionary } = await getTranslations({
 *     publicKey: process.env.TMS_PUBLIC_KEY!,
 *     manifestUrl: process.env.TMS_MANIFEST_URL!,
 *     locale,
 *   });
 *   return <TranslationsScript dictionary={dictionary}>{t('auth.login.title')}</TranslationsScript>;
 * }
 * ```
 */

import { formatMessage, resolveKey, type FormatParams, type Manifest, type Translations } from './index';

export interface ServerTranslationOptions {
  publicKey: string;
  manifestUrl: string;
  locale: string;
  environment?: 'development' | 'staging' | 'production';
  /** Manifest'in yeniden doğrulanma aralığı (saniye). Varsayılan: 60 */
  manifestRevalidate?: number;
  /** Bundle'ın cache süresi (saniye). Dosyalar immutable olduğu için uzun tutulur. */
  bundleRevalidate?: number;
}

export interface ServerTranslations {
  locale: string;
  version: number;
  dictionary: Translations;
  t: (key: string, params?: FormatParams, fallback?: string) => string;
}

/** Manifest'i Next fetch cache'i üzerinden getirir. */
export async function fetchManifest(options: ServerTranslationOptions): Promise<Manifest> {
  const url = new URL(options.manifestUrl);
  url.searchParams.set('environment', options.environment ?? 'production');

  const response = await fetch(url, {
    headers: { 'X-App-Key': options.publicKey },
    next: { revalidate: options.manifestRevalidate ?? 60, tags: ['tms-manifest'] },
  });

  if (!response.ok) throw new Error(`[TMS] Manifest alınamadı: ${response.status}`);
  return (await response.json()) as Manifest;
}

/**
 * Bir dilin sözlüğünü ve hazır `t` fonksiyonunu döner.
 * Manifest'te dil yoksa varsayılan dile düşer.
 */
export async function getTranslations(
  options: ServerTranslationOptions,
): Promise<ServerTranslations> {
  const manifest = await fetchManifest(options);

  const entry =
    manifest.locales.find((item) => item.code === options.locale) ??
    manifest.locales.find((item) => item.code === manifest.defaultLocale);

  if (!entry) {
    // Hiç yayın yoksa uygulama çökmesin: boş sözlükle anahtar adları görünür.
    return {
      locale: options.locale,
      version: 0,
      dictionary: {},
      t: (key, _params, fallback) => fallback ?? key,
    };
  }

  const response = await fetch(entry.bundleUrl, {
    next: { revalidate: options.bundleRevalidate ?? 3600, tags: ['tms-bundle'] },
  });
  if (!response.ok) throw new Error(`[TMS] Bundle alınamadı: ${response.status}`);

  const dictionary = (await response.json()) as Translations;

  return {
    locale: entry.code,
    version: entry.version,
    dictionary,
    t: (key, params, fallback) => {
      const raw = resolveKey(dictionary as Record<string, unknown>, key);
      return raw === undefined ? (fallback ?? key) : formatMessage(raw, params, entry.code);
    },
  };
}
