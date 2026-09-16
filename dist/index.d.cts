export { T as TmsClient, c as createTmsClient } from './client-B6H5IlWp.cjs';
import { K as KeyValueStorage } from './types-CJZQnKgg.cjs';
export { F as FormatParams, M as Manifest, a as ManifestLocale, b as ManifestNamespace, S as SyncResult, T as TmsClientOptions, c as Translations, f as formatMessage, r as resolveKey } from './types-CJZQnKgg.cjs';

/** Test ve fallback için bellek içi depo. Uygulama kapanınca içeriği kaybolur. */
declare function createMemoryStorage(): KeyValueStorage;
/**
 * `react-native-mmkv` örneğini SDK sözleşmesine uyarlar.
 *
 *   import { MMKV } from 'react-native-mmkv';
 *   const storage = createMmkvStorage(new MMKV({ id: 'tms-translations' }));
 */
declare function createMmkvStorage(mmkv: {
    getString(key: string): string | undefined;
    set(key: string, value: string): void;
    delete(key: string): void;
}): KeyValueStorage;
/**
 * Web/Expo ortamı için `localStorage` uyarlaması.
 * Gizli sekme veya kısıtlı depolama durumunda sessizce devre dışı kalır.
 */
declare function createWebStorage(): KeyValueStorage;

export { KeyValueStorage, createMemoryStorage, createMmkvStorage, createWebStorage };
