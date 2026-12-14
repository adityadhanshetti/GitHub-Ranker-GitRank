import { Award, Crown, Medal } from 'lucide-react';
import { cn } from '../lib/utils';

// Top three get their own mark. Colours are muted metals so they sit inside the palette.
export const PLACE = {
  1: { icon: Crown, color: '#e0b04a', label: 'First place' },
  2: { icon: Medal, color: '#b8bec8', label: 'Second place' },
  3: { icon: Award, color: '#c98a5a', label: 'Third place' },
};

export function RankMark({ rank, size = 16, className, showNumber = true }) {
  const p = PLACE[rank];
  if (!p) return <span className={cn('num font-mono', className)}>{rank}</span>;
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-mono', className)} title={p.label}>
      <p.icon size={size} strokeWidth={1.75} style={{ color: p.color }} aria-label={p.label} />
      {showNumber && <span className="num">{rank}</span>}
    </span>
  );
}
