/** OTA istemcisinin sözleşmeleri. Backend'in `@tms/shared` tipleriyle birebir uyumludur. */

export interface ManifestNamespace {
  name: string;
  version: number;
  bundleUrl: string;
  checksum: string;
}

export interface ManifestLocale {
  code: string;
  name: string;
  flag: string;
  flagUrl: string | null;
  version: number;
  bundleUrl: string;
  checksum: string;
  isDefault: boolean;
  namespaces?: ManifestNamespace[];
}

export interface Manifest {
  app: string;
  defaultLocale: string;
  environment: string;
  serverTime: string;
  locales: ManifestLocale[];
}

/** Düz ya da hiyerarşik çeviri sözlüğü. */
export type Translations = Record<string, unknown>;

/**
 * Anahtar-değer deposu soyutlaması.
 *
 * SDK bilerek `react-native-mmkv`'ye doğrudan bağlanmaz: paketi uygulama kurar,
 * örneği SDK'ya verir. Bu sayede SDK'nın kendisi RN bağımlılığı taşımaz ve
 * testlerde bellek içi depo ile çalışabilir.
 */
export interface KeyValueStorage {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
}

export interface TmsClientOptions {
  /** Panelden alınan public anahtar (X-App-Key). */
  publicKey: string;
  /** Örn: https://api.tms.domain.com/api/v1/ota/manifest */
  manifestUrl: string;
  /** Kalıcı depo. Verilmezse bellek içi depo kullanılır (uygulama kapanınca silinir). */
  storage?: KeyValueStorage;
  /** Uygulama derlenirken gömülen yedek çeviriler: { tr: {...}, en: {...} } */
  bundledTranslations?: Record<string, Translations>;
  /** İlk açılışta kullanılacak dil. Verilmezse kayıtlı dil, o da yoksa manifest varsayılanı. */
  initialLocale?: string;
  /** Yayın ortamı. Varsayılan: production */
  environment?: 'development' | 'staging' | 'production';
  /** Ağ isteklerinin zaman aşımı (ms). Varsayılan: 8000 */
  timeoutMs?: number;
  /** Tanılama günlükleri. */
  onLog?: (message: string, meta?: unknown) => void;
}

export interface SyncResult {
  locale: string;
  /** 'updated' yeni bundle indirildi, 'current' versiyon zaten güncel, 'offline' ağ hatası. */
  status: 'updated' | 'current' | 'offline' | 'unknown-locale';
  version?: number;
}
