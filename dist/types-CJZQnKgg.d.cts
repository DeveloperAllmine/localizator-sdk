/**
 * Hafif mesaj biçimlendirici.
 *
 * Tam ICU uygulaması değildir; panelin ürettiği kalıpları hedefler:
 *   - {{userName}} / {userName}      -> değişken yerleştirme
 *   - {count, plural, one {…} other {…}} -> Intl.PluralRules ile kategori seçimi
 *   - # işareti seçilen kategoride sayıya dönüşür
 *
 * Amaç: intl-messageformat gibi ~40 KB'lık bir bağımlılığı mobil paketine sokmadan
 * çevirilerin doğru görüntülenmesi.
 */
type FormatParams = Record<string, string | number>;
/** Değişkenleri yerleştirir ve varsa çoğul bloklarını çözer. */
declare function formatMessage(message: string, params?: FormatParams, locale?: string): string;
/**
 * Anahtarı sözlükte arar. Önce düz eşleşme ("a.b.c"), sonra ağaç yürüyüşü denenir;
 * böylece flat ve nested bundle'lar aynı kodla okunur.
 */
declare function resolveKey(source: Record<string, unknown>, key: string): string | undefined;

/** OTA istemcisinin sözleşmeleri. Backend'in `@tms/shared` tipleriyle birebir uyumludur. */
interface ManifestNamespace {
    name: string;
    version: number;
    bundleUrl: string;
    checksum: string;
}
interface ManifestLocale {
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
interface Manifest {
    app: string;
    defaultLocale: string;
    environment: string;
    serverTime: string;
    locales: ManifestLocale[];
}
/** Düz ya da hiyerarşik çeviri sözlüğü. */
type Translations = Record<string, unknown>;
/**
 * Anahtar-değer deposu soyutlaması.
 *
 * SDK bilerek `react-native-mmkv`'ye doğrudan bağlanmaz: paketi uygulama kurar,
 * örneği SDK'ya verir. Bu sayede SDK'nın kendisi RN bağımlılığı taşımaz ve
 * testlerde bellek içi depo ile çalışabilir.
 */
interface KeyValueStorage {
    getString(key: string): string | undefined;
    set(key: string, value: string): void;
    delete(key: string): void;
}
interface TmsClientOptions {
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
interface SyncResult {
    locale: string;
    /** 'updated' yeni bundle indirildi, 'current' versiyon zaten güncel, 'offline' ağ hatası. */
    status: 'updated' | 'current' | 'offline' | 'unknown-locale';
    version?: number;
}

export { type FormatParams as F, type KeyValueStorage as K, type Manifest as M, type SyncResult as S, type TmsClientOptions as T, type ManifestLocale as a, type ManifestNamespace as b, type Translations as c, formatMessage as f, resolveKey as r };
