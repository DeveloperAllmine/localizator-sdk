"use client";
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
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
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// src/react-native.ts
var react_native_exports = {};
__export(react_native_exports, {
  TmsClient: () => TmsClient,
  TmsProvider: () => TmsProvider,
  createMemoryStorage: () => createMemoryStorage,
  createMmkvStorage: () => createMmkvStorage,
  createNativeTmsClient: () => createNativeTmsClient,
  createTmsClient: () => createTmsClient,
  createWebStorage: () => createWebStorage,
  formatMessage: () => formatMessage,
  resolveKey: () => resolveKey,
  useTmsClient: () => useTmsClient,
  useTranslationOTA: () => useTranslationOTA
});
module.exports = __toCommonJS(react_native_exports);

// src/format.ts
var PLURAL_BLOCK = /\{\s*(\w+)\s*,\s*(plural|selectordinal)\s*,/;
function parseCategories(body) {
  const categories = {};
  let index = 0;
  while (index < body.length) {
    const braceStart = body.indexOf("{", index);
    if (braceStart === -1) break;
    const name = body.slice(index, braceStart).trim().replace(/^=/, "");
    let depth = 1;
    let cursor = braceStart + 1;
    while (cursor < body.length && depth > 0) {
      if (body[cursor] === "{") depth++;
      else if (body[cursor] === "}") depth--;
      cursor++;
    }
    if (name) categories[name] = body.slice(braceStart + 1, cursor - 1);
    index = cursor;
  }
  return categories;
}
function resolvePlural(message, params, locale) {
  const match = PLURAL_BLOCK.exec(message);
  if (!match) return message;
  const argName = match[1];
  const blockStart = match.index;
  let depth = 0;
  let cursor = blockStart;
  for (; cursor < message.length; cursor++) {
    if (message[cursor] === "{") depth++;
    else if (message[cursor] === "}") {
      depth--;
      if (depth === 0) break;
    }
  }
  const block = message.slice(blockStart, cursor + 1);
  const body = block.slice(match[0].length - blockStart + blockStart, block.length - 1);
  const categories = parseCategories(body);
  const value = Number(params[argName] ?? 0);
  const exact = categories[`${value}`];
  const rule = exact ?? categories[new Intl.PluralRules(locale, {
    type: match[2] === "selectordinal" ? "ordinal" : "cardinal"
  }).select(value)] ?? categories.other ?? "";
  const replaced = rule.replace(/#/g, String(value));
  return message.slice(0, blockStart) + replaced + message.slice(cursor + 1);
}
function formatMessage(message, params = {}, locale = "en") {
  let output = message;
  let guard = 0;
  while (PLURAL_BLOCK.test(output) && guard++ < 10) {
    const next = resolvePlural(output, params, locale);
    if (next === output) break;
    output = next;
  }
  output = output.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (match, raw) => {
    const name = raw.split(",")[0].trim();
    return name in params ? String(params[name]) : match;
  });
  output = output.replace(
    /\{\s*(\w+)\s*\}/g,
    (match, name) => name in params ? String(params[name]) : match
  );
  return output;
}
function resolveKey(source, key) {
  const direct = source[key];
  if (typeof direct === "string") return direct;
  let cursor = source;
  for (const segment of key.split(".")) {
    if (typeof cursor !== "object" || cursor === null) return void 0;
    cursor = cursor[segment];
  }
  return typeof cursor === "string" ? cursor : void 0;
}

// src/storage.ts
function createMemoryStorage() {
  const map = /* @__PURE__ */ new Map();
  return {
    getString: (key) => map.get(key),
    set: (key, value) => void map.set(key, value),
    delete: (key) => void map.delete(key)
  };
}
function createMmkvStorage(mmkv) {
  return {
    getString: (key) => mmkv.getString(key),
    set: (key, value) => mmkv.set(key, value),
    delete: (key) => mmkv.delete(key)
  };
}
function createWebStorage() {
  const available = (() => {
    try {
      const probe = "__tms_probe__";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      return true;
    } catch {
      return false;
    }
  })();
  if (!available) return createMemoryStorage();
  return {
    getString: (key) => window.localStorage.getItem(key) ?? void 0,
    set: (key, value) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {
      }
    },
    delete: (key) => window.localStorage.removeItem(key)
  };
}

// src/client.ts
var KEYS = {
  locale: "tms.locale",
  manifest: "tms.manifest",
  translations: (locale) => `tms.translations.${locale}`,
  version: (locale) => `tms.version.${locale}`
};
var TmsClient = class {
  constructor(options) {
    __publicField(this, "options");
    __publicField(this, "storage");
    __publicField(this, "listeners", /* @__PURE__ */ new Set());
    __publicField(this, "currentLocale");
    __publicField(this, "currentTranslations", {});
    __publicField(this, "manifest", null);
    this.options = { timeoutMs: 8e3, environment: "production", ...options };
    this.storage = options.storage ?? createMemoryStorage();
    const cachedManifest = this.storage.getString(KEYS.manifest);
    if (cachedManifest) {
      try {
        this.manifest = JSON.parse(cachedManifest);
      } catch {
        this.storage.delete(KEYS.manifest);
      }
    }
    this.currentLocale = options.initialLocale ?? this.storage.getString(KEYS.locale) ?? this.manifest?.defaultLocale ?? Object.keys(options.bundledTranslations ?? {})[0] ?? "en";
    this.currentTranslations = this.readTranslations(this.currentLocale);
  }
  // --- Okuma ---------------------------------------------------------------
  get locale() {
    return this.currentLocale;
  }
  get translations() {
    return this.currentTranslations;
  }
  /** Manifest'ten bilinen diller; dil seçici ekranı bunu kullanır. */
  get supportedLocales() {
    return this.manifest?.locales ?? [];
  }
  get version() {
    return Number(this.storage.getString(KEYS.version(this.currentLocale)) ?? 0);
  }
  /** Çeviriyi getirir; bulunamazsa `fallback` ya da anahtarın kendisi döner. */
  t(key, params, fallback) {
    const raw = resolveKey(this.currentTranslations, key);
    if (raw === void 0) return fallback ?? key;
    return formatMessage(raw, params, this.currentLocale);
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }
  // --- Yazma / senkronizasyon ----------------------------------------------
  /**
   * Uygulama açılışında çağrılır. Yerel içerik zaten constructor'da yüklendiği
   * için bu metot yalnızca arka plan senkronizasyonunu başlatır ve UI'ı bloklamaz.
   */
  async init() {
    return this.sync().catch((error) => {
      this.log("Arka plan senkronizasyonu ba\u015Far\u0131s\u0131z (offline mod devrede)", error);
      return { locale: this.currentLocale, status: "offline" };
    });
  }
  async setLocale(locale) {
    this.currentLocale = locale;
    this.storage.set(KEYS.locale, locale);
    this.currentTranslations = this.readTranslations(locale);
    this.emit();
    return this.sync(locale).catch(() => ({ locale, status: "offline" }));
  }
  /**
   * Manifest'i çeker; yalnızca sunucudaki versiyon yereldekinden büyükse
   * CDN'e gidip yeni bundle'ı indirir.
   */
  async sync(locale = this.currentLocale) {
    const manifest = await this.fetchManifest();
    this.manifest = manifest;
    this.storage.set(KEYS.manifest, JSON.stringify(manifest));
    const target = manifest.locales.find((item) => item.code === locale);
    if (!target) {
      this.log(`Manifest'te "${locale}" dili yok.`);
      return { locale, status: "unknown-locale" };
    }
    const localVersion = Number(this.storage.getString(KEYS.version(locale)) ?? 0);
    if (target.version <= localVersion) {
      return { locale, status: "current", version: localVersion };
    }
    const response = await this.request(target.bundleUrl);
    const translations = await response.json();
    this.storage.set(KEYS.translations(locale), JSON.stringify(translations));
    this.storage.set(KEYS.version(locale), String(target.version));
    if (locale === this.currentLocale) {
      this.currentTranslations = translations;
      this.emit();
    }
    this.log(`${locale} dili v${target.version} seviyesine g\xFCncellendi.`);
    return { locale, status: "updated", version: target.version };
  }
  // --- İç yardımcılar ------------------------------------------------------
  readTranslations(locale) {
    const cached = this.storage.getString(KEYS.translations(locale));
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        this.storage.delete(KEYS.translations(locale));
      }
    }
    return this.options.bundledTranslations?.[locale] ?? {};
  }
  async fetchManifest() {
    const url = new URL(this.options.manifestUrl);
    url.searchParams.set("environment", this.options.environment);
    const response = await this.request(url.toString(), {
      headers: { "X-App-Key": this.options.publicKey }
    });
    return await response.json();
  }
  async request(url, init = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.options.timeoutMs);
    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      if (!response.ok) throw new Error(`\u0130stek ba\u015Far\u0131s\u0131z: ${response.status} ${url}`);
      return response;
    } finally {
      clearTimeout(timer);
    }
  }
  emit() {
    for (const listener of this.listeners) listener();
  }
  log(message, meta) {
    this.options.onLog?.(`[TMS] ${message}`, meta);
  }
};
function createTmsClient(options) {
  return new TmsClient(options);
}

// src/react.tsx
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

// src/react-native.ts
function createNativeTmsClient(options) {
  const { mmkv, ...rest } = options;
  return new TmsClient({
    ...rest,
    storage: mmkv ? createMmkvStorage(mmkv) : createMemoryStorage()
  });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  TmsClient,
  TmsProvider,
  createMemoryStorage,
  createMmkvStorage,
  createNativeTmsClient,
  createTmsClient,
  createWebStorage,
  formatMessage,
  resolveKey,
  useTmsClient,
  useTranslationOTA
});
//# sourceMappingURL=react-native.cjs.map