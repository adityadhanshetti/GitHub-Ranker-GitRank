// Profile themes. A theme is cosmetic: an accent colour, a quiet cover pattern and a matching skyline ramp.
// Each one unlocks at a developer level.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
// Four contribution steps from the surface colour up to the full accent.
const ramp = (accent, base, steps = [0.28, 0.52, 0.76, 1]) => steps.map((t) => mix(base, accent, t));

const t = (key, name, level, pattern, dark, light) => ({
  key, name, level, pattern, accent: { dark, light },
  ramp: { dark: ramp(dark, '#1c1c1e'), light: ramp(light, '#f0f0f0', [0.25, 0.5, 0.78, 1]) },
});

export const THEMES = [
  t('amber', 'Amber', 1, 'dots', '#f2a33a', '#a35a06'),
  t('tide', 'Tide', 2, 'grid', '#3cc3b3', '#0f766e'),
  t('moss', 'Moss', 4, 'lines', '#86c775', '#3f7d20'),
  t('rose', 'Rose', 6, 'rings', '#f08fa0', '#be3455'),
  t('cobalt', 'Cobalt', 9, 'cross', '#6ea8ff', '#1d4ed8'),
  t('ember', 'Ember', 12, 'ticks', '#ff7a45', '#c2410c'),
];
export const DEFAULT_THEME = 'amber';
export const getTheme = (key) => THEMES.find((x) => x.key === key) || THEMES[0];
