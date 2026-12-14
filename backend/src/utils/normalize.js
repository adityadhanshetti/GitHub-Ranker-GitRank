// Canonical forms for free-text profile fields, so "india", "India " and "INDIA" are one value.

const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

// ---- countries: built from the runtime's ISO region names, plus common aliases ----
const EXCLUDE = new Set(['ZZ', 'EU', 'UN', 'EZ', 'XA', 'XB', 'AC', 'CP', 'DG', 'EA', 'IC', 'TA', 'QO']);
const names = new Intl.DisplayNames(['en'], { type: 'region' });
const byKey = new Map();
export const COUNTRIES = [];
for (const a of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
  for (const b of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const code = a + b;
    if (EXCLUDE.has(code)) continue;
    let name; try { name = names.of(code); } catch { continue; }
    if (!name || name === code || /unknown/i.test(name)) continue;
    COUNTRIES.push(name); byKey.set(fold(name), name); byKey.set(code.toLowerCase(), name);
  }
}
COUNTRIES.sort((x, y) => x.localeCompare(y));
const ALIASES = {
  usa: 'US', 'u s a': 'US', 'u s': 'US', america: 'US', 'united states of america': 'US',
  uk: 'GB', 'u k': 'GB', england: 'GB', scotland: 'GB', wales: 'GB', 'northern ireland': 'GB', 'great britain': 'GB', britain: 'GB',
  uae: 'AE', emirates: 'AE', korea: 'KR', 'republic of korea': 'KR', 'czech republic': 'CZ', turkey: 'TR', holland: 'NL', 'the netherlands': 'NL',
  'ivory coast': 'CI', russia: 'RU', 'russian federation': 'RU', vietnam: 'VN', 'viet nam': 'VN', burma: 'MM', swaziland: 'SZ', 'hong kong sar': 'HK',
  bharat: 'IN', 'people s republic of china': 'CN', prc: 'CN',
};
for (const [alias, code] of Object.entries(ALIASES)) { const n = byKey.get(code.toLowerCase()); if (n) byKey.set(alias, n); }

const titleCase = (s) => s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, p, c) => p + c.toUpperCase());

export function normalizeCountry(input) {
  const v = clean(input);
  if (!v) return '';
  return byKey.get(fold(v)) || titleCase(v); // unknown places still get consistent casing
}

// ---- programming languages ----
const KNOWN_LANGS = ['TypeScript', 'JavaScript', 'Python', 'Rust', 'Go', 'Java', 'Kotlin', 'C++', 'C#', 'C', 'Ruby', 'PHP', 'Swift', 'Dart', 'Scala', 'Elixir', 'Julia', 'Shell', 'HTML', 'CSS', 'SQL', 'R', 'Haskell', 'Lua', 'Perl', 'Objective-C', 'Zig', 'OCaml', 'Clojure', 'F#', 'Solidity', 'Vue', 'Svelte', 'Jupyter Notebook', 'PowerShell', 'Dockerfile'];
const langByKey = new Map(KNOWN_LANGS.map((l) => [l.toLowerCase(), l]));
const LANG_ALIASES = { ts: 'TypeScript', js: 'JavaScript', py: 'Python', golang: 'Go', 'c plus plus': 'C++', cpp: 'C++', csharp: 'C#', 'c sharp': 'C#', node: 'JavaScript', nodejs: 'JavaScript', 'node js': 'JavaScript', rb: 'Ruby' };

export function normalizeLanguage(input) {
  const v = clean(input);
  if (!v) return '';
  return langByKey.get(v.toLowerCase()) || LANG_ALIASES[fold(v)] || v;
}
export const normalizeLanguages = (list = []) => {
  const seen = new Set(); const out = [];
  for (const l of list) { const n = normalizeLanguage(l); if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); } }
  return out;
};
export const normalizeInterests = (list = []) => {
  const seen = new Set(); const out = [];
  for (const i of list) { const n = clean(i); if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); } }
  return out;
};
