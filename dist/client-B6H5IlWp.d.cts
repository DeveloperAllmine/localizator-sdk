import { T as TmsClientOptions, c as Translations, a as ManifestLocale, F as FormatParams, S as SyncResult } from './types-CJZQnKgg.cjs';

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

declare class TmsClient {
    private readonly options;
    private readonly storage;
    private readonly listeners;
    private currentLocale;
    private currentTranslations;
    private manifest;
    constructor(options: TmsClientOptions);
    get locale(): string;
    get translations(): Translations;
    /** Manifest'ten bilinen diller; dil seçici ekranı bunu kullanır. */
    get supportedLocales(): ManifestLocale[];
    get version(): number;
    /** Çeviriyi getirir; bulunamazsa `fallback` ya da anahtarın kendisi döner. */
    t(key: string, params?: FormatParams, fallback?: string): string;
    subscribe(listener: () => void): () => void;
    /**
     * Uygulama açılışında çağrılır. Yerel içerik zaten constructor'da yüklendiği
     * için bu metot yalnızca arka plan senkronizasyonunu başlatır ve UI'ı bloklamaz.
     */
    init(): Promise<SyncResult>;
    setLocale(locale: string): Promise<SyncResult>;
    /**
     * Manifest'i çeker; yalnızca sunucudaki versiyon yereldekinden büyükse
     * CDN'e gidip yeni bundle'ı indirir.
     */
    sync(locale?: string): Promise<SyncResult>;
    private readTranslations;
    private fetchManifest;
    private request;
    private emit;
    private log;
}
declare function createTmsClient(options: TmsClientOptions): TmsClient;

export { TmsClient as T, createTmsClient as c };
