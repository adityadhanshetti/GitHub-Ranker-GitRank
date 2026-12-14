import { useId } from 'react';
import { BadgeIcon } from './bits';
import { cn } from '../lib/utils';

// Rarity tiers. Colour is the signal: each tier has its own metal or hue, and the shape gets more ornate.
export const TIER_META = {
  common: { label: 'Common', rim: ['#9a9aa2', '#5d5d64'], face: '#26262a', icon: '#b9b9c0', text: '#a1a1a6' },
  uncommon: { label: 'Uncommon', rim: ['#74d69d', '#2f8a57'], face: '#15271d', icon: '#93e3b4', text: '#6fcf97' },
  rare: { label: 'Rare', rim: ['#7db2ff', '#2f62c4'], face: '#12203a', icon: '#a3c8ff', text: '#7db2ff' },
  epic: { label: 'Epic', rim: ['#f5ac4a', '#b4650f'], face: '#2b1c0a', icon: '#f8c981', text: '#f2a33a' },
  legendary: { label: 'Legendary', rim: ['#ffe596', '#c9972a'], face: '#2a210b', icon: '#ffeaaa', text: '#e8c547' },
};

const star = (cx, cy, points, outer, inner) => Array.from({ length: points * 2 }, (_, i) => {
  const a = (Math.PI / points) * i - Math.PI / 2; const r = i % 2 ? inner : outer;
  return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
}).join(' ');

const SHAPES = {
  common: { outer: <circle cx="32" cy="34" r="27" />, inner: <circle cx="32" cy="34" r="21" /> },
  uncommon: { outer: <polygon points="32,5 56,19 56,49 32,63 8,49 8,19" />, inner: <polygon points="32,12 50,22.5 50,45.5 32,56 14,45.5 14,22.5" /> },
  rare: { outer: <path d="M32 5 56 13v21c0 14-10 23-24 29C18 57 8 48 8 34V13Z" />, inner: <path d="M32 12 50 18v16c0 10-7 17-18 22C21 51 14 44 14 34V18Z" /> },
  epic: { outer: <polygon points={star(32, 34, 12, 29, 25.5)} />, inner: <circle cx="32" cy="34" r="19" /> },
  legendary: { outer: <polygon points={star(32, 36, 16, 28, 24.5)} />, inner: <circle cx="32" cy="36" r="18.5" /> },
};

/** A struck-metal style medal for a badge. `locked` renders it as a dim silhouette. */
export function BadgeMedal({ icon, tier = 'common', locked = false, size = 56, className }) {
  const id = useId().replace(/:/g, '');
  const m = TIER_META[tier] || TIER_META.common; const s = SHAPES[tier] || SHAPES.common;
  return (
    <span className={cn('relative inline-block shrink-0', className)} style={{ width: size, height: size, filter: locked ? 'grayscale(1)' : undefined, opacity: locked ? 0.45 : 1 }} aria-hidden="true">
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <defs>
          <linearGradient id={`r${id}`} x1="0.15" y1="0" x2="0.85" y2="1"><stop offset="0" stopColor={m.rim[0]} /><stop offset="1" stopColor={m.rim[1]} /></linearGradient>
        </defs>
        <g fill={`url(#r${id})`}>{s.outer}</g>
        <g fill={m.face} stroke={m.rim[0]} strokeOpacity="0.35" strokeWidth="1">{s.inner}</g>
        {tier === 'legendary' && <path d="M22 8.5 25 3l4 4 3-5 3 5 4-4 3 5.5v2.5H22Z" fill={`url(#r${id})`} />}
        {tier === 'epic' && <circle cx="32" cy="34" r="22.5" fill="none" stroke={m.rim[0]} strokeOpacity="0.3" strokeWidth="0.8" strokeDasharray="1.5 2.5" />}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center" style={{ color: m.icon, paddingTop: tier === 'legendary' ? size * 0.04 : 0 }}>
        <BadgeIcon name={icon} size={Math.round(size * 0.36)} />
      </span>
    </span>
  );
}

export const TierLabel = ({ tier, percent, className }) => {
  const m = TIER_META[tier] || TIER_META.common;
  return <span className={cn('inline-flex items-center gap-1.5 text-xs', className)}><i className="size-1.5 rounded-full" style={{ background: m.text }} /><span style={{ color: m.text }}>{m.label}</span>{percent != null && <span className="num font-mono text-muted">· {percent}% hold this</span>}</span>;
};
