import { resolveKey, formatMessage } from './chunk-6KHN25ED.js';

// src/server.ts
async function fetchManifest(options) {
  const url = new URL(options.manifestUrl);
  url.searchParams.set("environment", options.environment ?? "production");
  const response = await fetch(url, {
    headers: { "X-App-Key": options.publicKey },
    next: { revalidate: options.manifestRevalidate ?? 60, tags: ["tms-manifest"] }
  });
  if (!response.ok) throw new Error(`[TMS] Manifest al\u0131namad\u0131: ${response.status}`);
  return await response.json();
}
async function getTranslations(options) {
  const manifest = await fetchManifest(options);
  const entry = manifest.locales.find((item) => item.code === options.locale) ?? manifest.locales.find((item) => item.code === manifest.defaultLocale);
  if (!entry) {
    return {
      locale: options.locale,
      version: 0,
      dictionary: {},
      t: (key, _params, fallback) => fallback ?? key
    };
  }
  const response = await fetch(entry.bundleUrl, {
    next: { revalidate: options.bundleRevalidate ?? 3600, tags: ["tms-bundle"] }
  });
  if (!response.ok) throw new Error(`[TMS] Bundle al\u0131namad\u0131: ${response.status}`);
  const dictionary = await response.json();
  return {
    locale: entry.code,
    version: entry.version,
    dictionary,
    t: (key, params, fallback) => {
      const raw = resolveKey(dictionary, key);
      return raw === void 0 ? fallback ?? key : formatMessage(raw, params, entry.code);
    }
  };
}

export { fetchManifest, getTranslations };
//# sourceMappingURL=server.js.map
//# sourceMappingURL=server.js.map