import { forwardRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { cn, initials } from '../../lib/utils';

const btn = {
  base: 'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
  primary: 'bg-accent text-accent-fg hover:brightness-110',
  light: 'bg-fg text-bg hover:opacity-90',
  secondary: 'bg-raised text-fg border border-line hover:bg-line',
  ghost: 'text-fg2 hover:bg-raised hover:text-fg',
  danger: 'bg-neg/10 text-neg hover:bg-neg/20',
  sizes: { sm: 'h-8 px-3 text-[13px]', md: 'h-9 px-4 text-sm', lg: 'h-11 px-5 text-sm' },
};

export const Button = forwardRef(function Button({ variant = 'secondary', size = 'md', className, to, loading, children, ...p }, ref) {
  const cls = cn(btn.base, btn[variant], btn.sizes[size], className);
  if (to) return <Link ref={ref} to={to} className={cls} {...p}>{children}</Link>;
  return <button ref={ref} className={cls} disabled={loading || p.disabled} {...p}>{loading && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}{children}</button>;
});

export const Card = ({ className, ...p }) => <div className={cn('rounded-xl border border-line bg-card', className)} {...p} />;
export const CardHeader = ({ title, hint, action, className }) => (
  <div className={cn('flex items-start justify-between gap-4 px-5 pt-5', className)}>
    <div><h3 className="text-sm font-medium text-fg">{title}</h3>{hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}</div>
    {action}
  </div>
);

export const Avatar = ({ src, name, size = 32, className, ring }) => {
  const [failed, setFailed] = useState(false);
  return src && !failed
    ? <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(true)} className={cn('shrink-0 rounded-full bg-raised object-cover', className)} style={{ width: size, height: size, ...(ring && { boxShadow: `0 0 0 2px var(--card), 0 0 0 4px ${ring}` }) }} />
    : <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-raised text-xs font-medium text-fg2', className)} style={{ width: size, height: size, ...(ring && { boxShadow: `0 0 0 2px var(--card), 0 0 0 4px ${ring}` }) }}>{initials(name)}</span>;
};

export const Skeleton = ({ className }) => <div className={cn('animate-pulse rounded-md bg-raised', className)} />;

export const Input = forwardRef(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn('h-9 w-full rounded-lg border border-line bg-raised px-3 text-sm text-fg placeholder:text-muted transition-colors focus:border-accent/60 focus:outline-none', className)} {...p} />;
});
export const Textarea = forwardRef(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn('min-h-20 w-full rounded-lg border border-line bg-raised px-3 py-2 text-sm text-fg placeholder:text-muted transition-colors focus:border-accent/60 focus:outline-none', className)} {...p} />;
});
export const Select = ({ className, children, ...p }) => (
  <select className={cn('h-9 rounded-lg border border-line bg-raised px-3 text-sm text-fg transition-colors focus:border-accent/60 focus:outline-none', className)} {...p}>{children}</select>
);
export const Field = ({ label, hint, children }) => (
  <label className="block"><span className="mb-1.5 block text-[13px] font-medium text-fg2">{label}</span>{children}{hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}</label>
);

export const Keycap = ({ children }) => <kbd className="rounded border border-line bg-raised px-1.5 font-mono text-[11px] text-muted">{children}</kbd>;

export const Segmented = ({ options, value, onChange, className }) => (
  <div className={cn('inline-flex rounded-lg border border-line bg-raised p-0.5', className)} role="tablist">
    {options.map((o) => (
      <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
        className={cn('h-8 rounded-md px-3 text-[13px] transition-colors', value === o.value ? 'bg-card text-fg shadow-sm ring-1 ring-line' : 'text-muted hover:text-fg')}>{o.label}</button>
    ))}
  </div>
);

export const EmptyState = ({ icon: Icon = Inbox, title, text, action }) => (
  <div className="flex flex-col items-center px-6 py-12 text-center">
    <Icon size={20} strokeWidth={1.5} className="text-muted" />
    <p className="mt-3 text-sm font-medium text-fg">{title}</p>
    {text && <p className="mt-1 max-w-sm text-[13px] text-muted">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
export const ErrorState = ({ error, onRetry }) => (
  <div className="flex flex-col items-center px-6 py-12 text-center">
    <AlertCircle size={20} strokeWidth={1.5} className="text-neg" />
    <p className="mt-3 text-sm font-medium text-fg">Could not load this</p>
    <p className="mt-1 max-w-sm text-[13px] text-muted">{error?.response?.data?.error?.message || error?.message || 'The server did not respond'}</p>
    {onRetry && <Button size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
  </div>
);

export const Delta = ({ value, suffix = '%', compare }) => {
  if (value === 0) return <span className="num text-[13px] text-muted">No change{compare && ` ${compare}`}</span>;
  return <span className={cn('num text-[13px]', value > 0 ? 'text-pos' : 'text-neg')}>{value > 0 ? '+' : '−'}{Math.abs(value)}{suffix}{compare && <span className="text-muted"> {compare}</span>}</span>;
};

export const RankMove = ({ value }) => {
  if (!value) return <span className="num font-mono text-xs text-muted">–</span>;
  return <span className={cn('num font-mono text-xs', value > 0 ? 'text-pos' : 'text-neg')}>{value > 0 ? '▲' : '▼'} {Math.abs(value)}</span>;
};

export const ProgressBar = ({ value, className }) => (
  <div className={cn('h-1.5 overflow-hidden rounded-full bg-raised', className)}>
    <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${Math.round(Math.min(1, value) * 100)}%` }} />
  </div>
);

export const PageHeader = ({ title, text, action }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div><h1 className="text-2xl font-medium tracking-tight text-fg">{title}</h1>{text && <p className="mt-1 text-sm text-fg2">{text}</p>}</div>
    {action}
  </div>
);

export const Chip = ({ active, onClick, children, onRemove }) => (
  <button type="button" onClick={onClick} className={cn('inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors', active ? 'border-accent/50 bg-accent-soft text-fg' : 'border-line text-fg2 hover:bg-raised hover:text-fg')}>
    {children}{onRemove && <span onClick={(e) => { e.stopPropagation(); onRemove(); }} className="text-muted hover:text-fg">×</span>}
  </button>
);
