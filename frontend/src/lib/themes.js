// Turns an API theme object into inline CSS variables and a cover pattern for the current colour mode.
export function themeVars(theme, mode) {
  if (!theme) return {};
  const accent = theme.accent[mode];
  return { '--accent': accent, '--accent-soft': `color-mix(in srgb, ${accent} 12%, transparent)`, '--accent-fg': mode === 'dark' ? '#1a1204' : '#ffffff' };
}

export function coverStyle(pattern, mode, accent) {
  const c = `color-mix(in srgb, ${accent} ${mode === 'dark' ? 38 : 30}%, transparent)`;
  const base = { backgroundColor: 'var(--raised)' };
  switch (pattern) {
    case 'grid': return { ...base, backgroundImage: `linear-gradient(${c} 1px, transparent 1px), linear-gradient(90deg, ${c} 1px, transparent 1px)`, backgroundSize: '20px 20px' };
    case 'lines': return { ...base, backgroundImage: `repeating-linear-gradient(135deg, ${c} 0 1px, transparent 1px 11px)` };
    case 'rings': return { ...base, backgroundImage: `repeating-radial-gradient(circle at 85% 130%, ${c} 0 1px, transparent 1px 15px)` };
    case 'cross': {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16));
      const stroke = encodeURIComponent(`rgba(${r},${g},${b},${mode === 'dark' ? 0.45 : 0.4})`);
      return { ...base, backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpath d='M11 8v6M8 11h6' stroke='${stroke}' stroke-width='1'/%3E%3C/svg%3E")` };
    }
    case 'ticks': return { ...base, backgroundImage: `repeating-linear-gradient(90deg, ${c} 0 1px, transparent 1px 12px)` };
    default: return { ...base, backgroundImage: `radial-gradient(${c} 1px, transparent 1.2px)`, backgroundSize: '14px 14px' };
  }
}
