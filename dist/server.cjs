'use strict';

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

exports.fetchManifest = fetchManifest;
exports.getTranslations = getTranslations;
//# sourceMappingURL=server.cjs.map
//# sourceMappingURL=server.cjs.map