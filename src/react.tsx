'use client';

/**
 * React bağlamı ve kancalar.
 *
 * `useSyncExternalStore` kullanılır: OTA güncellemesi geldiğinde yalnızca çeviri
 * okuyan bileşenler yeniden çizilir, ağaç kökünden render tetiklenmez.
 */

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { TmsClient } from './client';
import type { FormatParams } from './format';
import type { ManifestLocale } from './types';

const TmsContext = createContext<TmsClient | null>(null);

export function TmsProvider({
  client,
  children,
  /** false yapılırsa açılışta otomatik senkronizasyon yapılmaz. */
  autoSync = true,
}: {
  client: TmsClient;
  children: ReactNode;
  autoSync?: boolean;
}) {
  useEffect(() => {
    if (autoSync) void client.init();
  }, [client, autoSync]);

  return createElement(TmsContext.Provider, { value: client }, children);
}

export function useTmsClient(): TmsClient {
  const client = useContext(TmsContext);
  if (!client) throw new Error('useTmsClient, TmsProvider içinde kullanılmalı.');
  return client;
}

/** Çeviri fonksiyonu + aktif dil bilgisi. OTA güncellemesinde otomatik tazelenir. */
export function useTranslationOTA(): {
  t: (key: string, params?: FormatParams, fallback?: string) => string;
  locale: string;
  version: number;
  supportedLocales: ManifestLocale[];
  setLocale: (locale: string) => Promise<unknown>;
  sync: () => Promise<unknown>;
} {
  const client = useTmsClient();

  const subscribe = useCallback((listener: () => void) => client.subscribe(listener), [client]);
  // Snapshot olarak "dil + versiyon" yeterli: içerik değişimi versiyonu artırır.
  const getSnapshot = useCallback(() => `${client.locale}:${client.version}`, [client]);

  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return useMemo(
    () => ({
      t: (key, params, fallback) => client.t(key, params, fallback),
      locale: client.locale,
      version: client.version,
      supportedLocales: client.supportedLocales,
      setLocale: (locale: string) => client.setLocale(locale),
      sync: () => client.sync(),
    }),
    // snapshot değiştiğinde yeni fonksiyon kimlikleri üretilir -> tüketiciler tazelenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [client, snapshot],
  );
}
