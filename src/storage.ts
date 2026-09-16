import type { KeyValueStorage } from './types';

/** Test ve fallback için bellek içi depo. Uygulama kapanınca içeriği kaybolur. */
export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getString: (key) => map.get(key),
    set: (key, value) => void map.set(key, value),
    delete: (key) => void map.delete(key),
  };
}

/**
 * `react-native-mmkv` örneğini SDK sözleşmesine uyarlar.
 *
 *   import { MMKV } from 'react-native-mmkv';
 *   const storage = createMmkvStorage(new MMKV({ id: 'tms-translations' }));
 */
export function createMmkvStorage(mmkv: {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
}): KeyValueStorage {
  return {
    getString: (key) => mmkv.getString(key),
    set: (key, value) => mmkv.set(key, value),
    delete: (key) => mmkv.delete(key),
  };
}

/**
 * Web/Expo ortamı için `localStorage` uyarlaması.
 * Gizli sekme veya kısıtlı depolama durumunda sessizce devre dışı kalır.
 */
export function createWebStorage(): KeyValueStorage {
  const available = (() => {
    try {
      const probe = '__tms_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch {
      return false;
    }
  })();

  if (!available) return createMemoryStorage();

  return {
    getString: (key) => window.localStorage.getItem(key) ?? undefined,
    set: (key, value) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        /* kota dolu: sessizce geç, çeviri yine bellekte çalışır */
      }
    },
    delete: (key) => window.localStorage.removeItem(key),
  };
}
