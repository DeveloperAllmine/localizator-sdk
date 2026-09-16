/**
 * OTA çeviri istemcisi — offline-first.
 *
 * Açılış önceliği (mimari dokümanı §3):
 *   1. Kalıcı depodaki (MMKV) son indirilen JSON
 *   2. Uygulamaya gömülü (bundled) JSON
 *   3. Arka planda OTA güncellemesi
 *
 * Uygulama 1. adımdan sonra HEMEN açılır; ağ beklenmez. Güncelleme geldiğinde
 * abone olan bileşenler yeniden çizilir (hot-reload).
 */

import { formatMessage, resolveKey, type FormatParams } from './format';
import { createMemoryStorage } from './storage';
import type {
  KeyValueStorage,
  Manifest,
  ManifestLocale,
  SyncResult,
  TmsClientOptions,
  Translations,
} from './types';

const KEYS = {
  locale: 'tms.locale',
  manifest: 'tms.manifest',
  translations: (locale: string) => `tms.translations.${locale}`,
  version: (locale: string) => `tms.version.${locale}`,
};

export class TmsClient {
  private readonly options: Required<Pick<TmsClientOptions, 'timeoutMs' | 'environment'>> &
    TmsClientOptions;
  private readonly storage: KeyValueStorage;
  private readonly listeners = new Set<() => void>();

  private currentLocale: string;
  private currentTranslations: Translations = {};
  private manifest: Manifest | null = null;

  constructor(options: TmsClientOptions) {
    this.options = { timeoutMs: 8000, environment: 'production', ...options };
    this.storage = options.storage ?? createMemoryStorage();

    const cachedManifest = this.storage.getString(KEYS.manifest);
    if (cachedManifest) {
      try {
        this.manifest = JSON.parse(cachedManifest) as Manifest;
      } catch {
        this.storage.delete(KEYS.manifest);
      }
    }

    this.currentLocale =
      options.initialLocale ??
      this.storage.getString(KEYS.locale) ??
      this.manifest?.defaultLocale ??
      Object.keys(options.bundledTranslations ?? {})[0] ??
      'en';

    this.currentTranslations = this.readTranslations(this.currentLocale);
  }

  // --- Okuma ---------------------------------------------------------------

  get locale(): string {
    return this.currentLocale;
  }

  get translations(): Translations {
    return this.currentTranslations;
  }

  /** Manifest'ten bilinen diller; dil seçici ekranı bunu kullanır. */
  get supportedLocales(): ManifestLocale[] {
    return this.manifest?.locales ?? [];
  }

  get version(): number {
    return Number(this.storage.getString(KEYS.version(this.currentLocale)) ?? 0);
  }

  /** Çeviriyi getirir; bulunamazsa `fallback` ya da anahtarın kendisi döner. */
  t(key: string, params?: FormatParams, fallback?: string): string {
    const raw = resolveKey(this.currentTranslations as Record<string, unknown>, key);
    if (raw === undefined) return fallback ?? key;
    return formatMessage(raw, params, this.currentLocale);
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  // --- Yazma / senkronizasyon ----------------------------------------------

  /**
   * Uygulama açılışında çağrılır. Yerel içerik zaten constructor'da yüklendiği
   * için bu metot yalnızca arka plan senkronizasyonunu başlatır ve UI'ı bloklamaz.
   */
  async init(): Promise<SyncResult> {
    return this.sync().catch((error) => {
      this.log('Arka plan senkronizasyonu başarısız (offline mod devrede)', error);
      return { locale: this.currentLocale, status: 'offline' as const };
    });
  }

  async setLocale(locale: string): Promise<SyncResult> {
    this.currentLocale = locale;
    this.storage.set(KEYS.locale, locale);
    this.currentTranslations = this.readTranslations(locale);
    this.emit();

    return this.sync(locale).catch(() => ({ locale, status: 'offline' as const }));
  }

  /**
   * Manifest'i çeker; yalnızca sunucudaki versiyon yereldekinden büyükse
   * CDN'e gidip yeni bundle'ı indirir.
   */
  async sync(locale = this.currentLocale): Promise<SyncResult> {
    const manifest = await this.fetchManifest();
    this.manifest = manifest;
    this.storage.set(KEYS.manifest, JSON.stringify(manifest));

    const target = manifest.locales.find((item) => item.code === locale);
    if (!target) {
      this.log(`Manifest'te "${locale}" dili yok.`);
      return { locale, status: 'unknown-locale' };
    }

    const localVersion = Number(this.storage.getString(KEYS.version(locale)) ?? 0);
    if (target.version <= localVersion) {
      return { locale, status: 'current', version: localVersion };
    }

    const response = await this.request(target.bundleUrl);
    const translations = (await response.json()) as Translations;

    this.storage.set(KEYS.translations(locale), JSON.stringify(translations));
    this.storage.set(KEYS.version(locale), String(target.version));

    if (locale === this.currentLocale) {
      this.currentTranslations = translations;
      this.emit();
    }

    this.log(`${locale} dili v${target.version} seviyesine güncellendi.`);
    return { locale, status: 'updated', version: target.version };
  }

  // --- İç yardımcılar ------------------------------------------------------

  private readTranslations(locale: string): Translations {
    const cached = this.storage.getString(KEYS.translations(locale));
    if (cached) {
      try {
        return JSON.parse(cached) as Translations;
      } catch {
        // Bozuk cache uygulamayı kilitlemesin: temizle ve gömülü sürüme düş.
        this.storage.delete(KEYS.translations(locale));
      }
    }
    return this.options.bundledTranslations?.[locale] ?? {};
  }

  private async fetchManifest(): Promise<Manifest> {
    const url = new URL(this.options.manifestUrl);
    url.searchParams.set('environment', this.options.environment);

    const response = await this.request(url.toString(), {
      headers: { 'X-App-Key': this.options.publicKey },
    });
    return (await response.json()) as Manifest;
  }

  private async request(url: string, init: RequestInit = {}): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.options.timeoutMs);

    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      if (!response.ok) throw new Error(`İstek başarısız: ${response.status} ${url}`);
      return response;
    } finally {
      clearTimeout(timer);
    }
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  private log(message: string, meta?: unknown): void {
    this.options.onLog?.(`[TMS] ${message}`, meta);
  }
}

export function createTmsClient(options: TmsClientOptions): TmsClient {
  return new TmsClient(options);
}
