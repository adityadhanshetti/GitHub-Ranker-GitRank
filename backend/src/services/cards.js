import { dayKey } from '../utils/dates.js';
import { getTheme } from './themes.js';

const SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = (v) => Number(v || 0).toLocaleString('en-US');
const initials = (name = '') => esc(name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase());

// Last 40 weeks as a contribution grid, coloured with the theme's ramp.
function gridCells(calendar, ramp, empty, x0, y0, cell = 20, gap = 4) {
  const counts = new Map(calendar.map((d) => [d.date, d.count]));
  const nz = calendar.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const busy = nz.length ? nz[Math.floor(0.95 * (nz.length - 1))] : 0;
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const start = new Date(today); start.setUTCDate(start.getUTCDate() - today.getUTCDay() - 39 * 7);
  let out = '';
  for (let c = 0; c < 40; c++) for (let r = 0; r < 7; r++) {
    const d = new Date(start); d.setUTCDate(start.getUTCDate() + c * 7 + r);
    if (d > today) continue;
    const count = counts.get(dayKey(d)) || 0;
    const lvl = count <= 0 ? 0 : busy <= 0 ? 4 : 1 + Math.min(3, Math.floor((count / busy) * 4));
    out += `<rect x="${x0 + c * (cell + gap)}" y="${y0 + r * (cell + gap)}" width="${cell}" height="${cell}" rx="4" fill="${lvl ? ramp[lvl - 1] : empty}"/>`;
  }
  return out;
}

export function shareCardSvg({ developer: d, stats, ranks, badges, level, theme }, host = 'gitrank') {
  const th = theme || getTheme();
  const accent = th.accent.dark; const ramp = th.ramp.dark;
  const stat = (x, label, value) => `<text x="${x}" y="318" font-family="${SANS}" font-size="20" fill="#85858b">${esc(label)}</text><text x="${x}" y="372" font-family="${SANS}" font-size="52" font-weight="500" fill="#ededed" letter-spacing="-1">${esc(value)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${esc(d.name)} on GitRank">
<rect width="1200" height="630" fill="#141415"/>
<rect x="24" y="24" width="1152" height="582" rx="24" fill="#19191b" stroke="#2a2a2c"/>
<g transform="translate(64 64)"><rect width="36" height="36" rx="9" fill="#232325"/><path d="M11 25V11m7 14V16m7 9V20" stroke="${accent}" stroke-width="3.4" stroke-linecap="round"/><text x="50" y="26" font-family="${SANS}" font-size="22" font-weight="500" fill="#ededed">GitRank</text></g>
<text x="1136" y="90" text-anchor="end" font-family="${MONO}" font-size="18" fill="#85858b">Level ${esc(level.level)}</text>
<circle cx="96" cy="176" r="40" fill="#232325"/><text x="96" y="188" text-anchor="middle" font-family="${SANS}" font-size="32" font-weight="500" fill="#a1a1a6">${initials(d.name)}</text>
<text x="156" y="170" font-family="${SANS}" font-size="44" font-weight="500" fill="#ededed" letter-spacing="-1">${esc((d.name || d.username).slice(0, 28))}</text>
<text x="156" y="206" font-family="${MONO}" font-size="22" fill="#85858b">@${esc(d.username)}</text>
<line x1="64" y1="256" x2="1136" y2="256" stroke="#2a2a2c"/>
${stat(64, 'Global rank', ranks.global ? '#' + n(ranks.global) : '–')}
${stat(344, 'Score', n(d.score))}
${stat(664, 'Streak', `${n(stats.currentStreak)} days`)}
${stat(944, 'Badges', n(badges.length))}
${gridCells(stats.calendar || [], ramp, '#232325', 64, 404)}
<text x="1136" y="596" text-anchor="end" font-family="${MONO}" font-size="16" fill="#85858b">${esc(host)}/developer/${esc(d.username)}</text>
</svg>`;
}

export function badgeSvg({ developer: d, ranks, theme }) {
  const th = theme || getTheme();
  const label = 'GitRank';
  const value = `${ranks.global ? '#' + n(ranks.global) + ' · ' : ''}${n(d.score)} pts`;
  const lw = 72; const vw = Math.round(value.length * 6.6 + 20); const w = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="22" viewBox="0 0 ${w} 22" role="img" aria-label="${esc(label)}: ${esc(value)}">
<clipPath id="r"><rect width="${w}" height="22" rx="5"/></clipPath>
<g clip-path="url(#r)"><rect width="${lw}" height="22" fill="#232325"/><rect x="${lw}" width="${vw}" height="22" fill="${th.accent.dark}"/></g>
<path d="M10 15V8m4 7v-5m4 5v-3" stroke="${th.accent.dark}" stroke-width="2" stroke-linecap="round" transform="translate(-2 0)"/>
<g font-family="${SANS}" font-size="11" font-weight="500"><text x="26" y="15" fill="#ededed">${esc(label)}</text><text x="${lw + vw / 2}" y="15" text-anchor="middle" fill="#1a1204">${esc(value)}</text></g>
</svg>`;
}
