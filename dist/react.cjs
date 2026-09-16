"use client";
"use strict";
"use client";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/react.tsx
var react_exports = {};
__export(react_exports, {
  TmsProvider: () => TmsProvider,
  useTmsClient: () => useTmsClient,
  useTranslationOTA: () => useTranslationOTA
});
module.exports = __toCommonJS(react_exports);
var import_react = require("react");
var TmsContext = (0, import_react.createContext)(null);
function TmsProvider({
  client,
  children,
  /** false yapılırsa açılışta otomatik senkronizasyon yapılmaz. */
  autoSync = true
}) {
  (0, import_react.useEffect)(() => {
    if (autoSync) void client.init();
  }, [client, autoSync]);
  return (0, import_react.createElement)(TmsContext.Provider, { value: client }, children);
}
function useTmsClient() {
  const client = (0, import_react.useContext)(TmsContext);
  if (!client) throw new Error("useTmsClient, TmsProvider i\xE7inde kullan\u0131lmal\u0131.");
  return client;
}
function useTranslationOTA() {
  const client = useTmsClient();
  const subscribe = (0, import_react.useCallback)((listener) => client.subscribe(listener), [client]);
  const getSnapshot = (0, import_react.useCallback)(() => `${client.locale}:${client.version}`, [client]);
  const snapshot = (0, import_react.useSyncExternalStore)(subscribe, getSnapshot, getSnapshot);
  return (0, import_react.useMemo)(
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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  TmsProvider,
  useTmsClient,
  useTranslationOTA
});
//# sourceMappingURL=react.cjs.map