"use client";
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// src/react.tsx
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore
} from "react";
var TmsContext = createContext(null);
function TmsProvider({
  client,
  children,
  /** false yapılırsa açılışta otomatik senkronizasyon yapılmaz. */
  autoSync = true
}) {
  useEffect(() => {
    if (autoSync) void client.init();
  }, [client, autoSync]);
  return createElement(TmsContext.Provider, { value: client }, children);
}
function useTmsClient() {
  const client = useContext(TmsContext);
  if (!client) throw new Error("useTmsClient, TmsProvider i\xE7inde kullan\u0131lmal\u0131.");
  return client;
}
function useTranslationOTA() {
  const client = useTmsClient();
  const subscribe = useCallback((listener) => client.subscribe(listener), [client]);
  const getSnapshot = useCallback(() => `${client.locale}:${client.version}`, [client]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return useMemo(
    () => ({
      t: (key, params, fallback) => client.t(key, params, fallback),
      locale: client.locale,
      version: client.version,
      supportedLocales: client.supportedLocales,
      setLocale: (locale) => client.setLocale(locale),
      sync: () => client.sync()
    }),
    // snapshot değiştiğinde yeni fonksiyon kimlikleri üretilir -> tüketiciler tazelenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [client, snapshot]
  );
}

export {
  __publicField,
  TmsProvider,
  useTmsClient,
  useTranslationOTA
};
//# sourceMappingURL=chunk-YLUBPHJ6.js.map