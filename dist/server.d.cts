import { c as Translations, F as FormatParams, M as Manifest } from './types-CJZQnKgg.cjs';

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

interface ServerTranslationOptions {
    publicKey: string;
    manifestUrl: string;
    locale: string;
    environment?: 'development' | 'staging' | 'production';
    /** Manifest'in yeniden doğrulanma aralığı (saniye). Varsayılan: 60 */
    manifestRevalidate?: number;
    /** Bundle'ın cache süresi (saniye). Dosyalar immutable olduğu için uzun tutulur. */
    bundleRevalidate?: number;
}
interface ServerTranslations {
    locale: string;
    version: number;
    dictionary: Translations;
    t: (key: string, params?: FormatParams, fallback?: string) => string;
}
/** Manifest'i Next fetch cache'i üzerinden getirir. */
declare function fetchManifest(options: ServerTranslationOptions): Promise<Manifest>;
/**
 * Bir dilin sözlüğünü ve hazır `t` fonksiyonunu döner.
 * Manifest'te dil yoksa varsayılan dile düşer.
 */
declare function getTranslations(options: ServerTranslationOptions): Promise<ServerTranslations>;

export { type ServerTranslationOptions, type ServerTranslations, fetchManifest, getTranslations };
