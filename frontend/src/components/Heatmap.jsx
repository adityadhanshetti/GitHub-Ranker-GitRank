import { useMemo } from 'react';
import { cn } from '../lib/utils';

// GitHub-style contribution grid, one column per week. Accent steps mix into the card surface.
const LEVELS = ['var(--raised)', 'color-mix(in srgb, var(--accent) 28%, var(--card))', 'color-mix(in srgb, var(--accent) 52%, var(--card))', 'color-mix(in srgb, var(--accent) 76%, var(--card))', 'var(--accent)'];

export function Heatmap({ calendar = [], className }) {
  const { weeks, months, total } = useMemo(() => {
    const map = new Map(calendar.map((d) => [d.date, d.count]));
    const end = new Date(); end.setUTCHours(0, 0, 0, 0);
    const start = new Date(end); start.setUTCDate(start.getUTCDate() - 52 * 7 - end.getUTCDay());
    const max = Math.max(1, ...calendar.map((d) => d.count));
    const weeks = []; const months = []; let total = 0;
    for (let w = 0; w < 53; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const dt = new Date(start); dt.setUTCDate(start.getUTCDate() + w * 7 + d);
        if (dt > end) { col.push(null); continue; }
        const key = dt.toISOString().slice(0, 10); const count = map.get(key) || 0; total += count;
        const q = count === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((count / max) * 4)));
        col.push({ key, count, q });
        if (d === 0 && dt.getUTCDate() <= 7) months.push({ w, label: dt.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }) });
      }
      weeks.push(col);
    }
    return { weeks, months, total };
  }, [calendar]);

  return (
    <div className={cn('overflow-x-auto scroll-thin', className)}>
      <div className="min-w-[720px]">
        <div className="relative mb-1 h-4 font-mono text-[11px] text-muted" style={{ marginLeft: 0 }}>
          {months.map((m) => <span key={m.w} className="absolute" style={{ left: `calc(${m.w} * (100% / 53))` }}>{m.label}</span>)}
        </div>
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(53, minmax(0, 1fr))' }} role="img" aria-label={`${total} contributions in the last year`}>
          {weeks.map((col, i) => (
            <div key={i} className="grid gap-[3px]">
              {col.map((c, j) => c
                ? <div key={j} title={`${c.count} contribution${c.count === 1 ? '' : 's'} on ${c.key}`} className="aspect-square rounded-[3px]" style={{ background: LEVELS[c.q] }} />
                : <div key={j} className="aspect-square" />)}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-muted">
          <span className="num">{total.toLocaleString('en-US')} contributions in the last year</span>
          <span className="flex items-center gap-1.5">Less {LEVELS.map((l, i) => <i key={i} className="size-2.5 rounded-[3px]" style={{ background: l }} />)} More</span>
        </div>
      </div>
    </div>
  );
}
