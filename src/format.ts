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

export type FormatParams = Record<string, string | number>;

const PLURAL_BLOCK = /\{\s*(\w+)\s*,\s*(plural|selectordinal)\s*,/;

/** `one {…} other {…}` gövdesini kategori -> metin haritasına çevirir. */
function parseCategories(body: string): Record<string, string> {
  const categories: Record<string, string> = {};
  let index = 0;

  while (index < body.length) {
    const braceStart = body.indexOf('{', index);
    if (braceStart === -1) break;

    const name = body.slice(index, braceStart).trim().replace(/^=/, '');
    let depth = 1;
    let cursor = braceStart + 1;
    while (cursor < body.length && depth > 0) {
      if (body[cursor] === '{') depth++;
      else if (body[cursor] === '}') depth--;
      cursor++;
    }

    if (name) categories[name] = body.slice(braceStart + 1, cursor - 1);
    index = cursor;
  }

  return categories;
}

/** Bir plural bloğunu, params'taki sayıya göre tek bir metne indirger. */
function resolvePlural(message: string, params: FormatParams, locale: string): string {
  const match = PLURAL_BLOCK.exec(message);
  if (!match) return message;

  const argName = match[1]!;
  const blockStart = match.index;

  // Bloğun kapanış parantezini dengeli tarayarak bul.
  let depth = 0;
  let cursor = blockStart;
  for (; cursor < message.length; cursor++) {
    if (message[cursor] === '{') depth++;
    else if (message[cursor] === '}') {
      depth--;
      if (depth === 0) break;
    }
  }

  const block = message.slice(blockStart, cursor + 1);
  const body = block.slice(match[0].length - blockStart + blockStart, block.length - 1);
  const categories = parseCategories(body);

  const value = Number(params[argName] ?? 0);
  const exact = categories[`${value}`];
  const rule =
    exact ??
    categories[
      new Intl.PluralRules(locale, {
        type: match[2] === 'selectordinal' ? 'ordinal' : 'cardinal',
      }).select(value)
    ] ??
    categories.other ??
    '';

  const replaced = rule.replace(/#/g, String(value));
  return message.slice(0, blockStart) + replaced + message.slice(cursor + 1);
}

/** Değişkenleri yerleştirir ve varsa çoğul bloklarını çözer. */
export function formatMessage(
  message: string,
  params: FormatParams = {},
  locale = 'en',
): string {
  let output = message;

  // Birden fazla plural bloğu olabilir; hepsi tükenene kadar çöz.
  let guard = 0;
  while (PLURAL_BLOCK.test(output) && guard++ < 10) {
    const next = resolvePlural(output, params, locale);
    if (next === output) break;
    output = next;
  }

  output = output.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (match, raw: string) => {
    const name = raw.split(',')[0]!.trim();
    return name in params ? String(params[name]) : match;
  });

  output = output.replace(/\{\s*(\w+)\s*\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );

  return output;
}

/**
 * Anahtarı sözlükte arar. Önce düz eşleşme ("a.b.c"), sonra ağaç yürüyüşü denenir;
 * böylece flat ve nested bundle'lar aynı kodla okunur.
 */
export function resolveKey(source: Record<string, unknown>, key: string): string | undefined {
  const direct = source[key];
  if (typeof direct === 'string') return direct;

  let cursor: unknown = source;
  for (const segment of key.split('.')) {
    if (typeof cursor !== 'object' || cursor === null) return undefined;
    cursor = (cursor as Record<string, unknown>)[segment];
  }

  return typeof cursor === 'string' ? cursor : undefined;
}
