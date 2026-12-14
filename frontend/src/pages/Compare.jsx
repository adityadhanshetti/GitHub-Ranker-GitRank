import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GitCompareArrows, Search } from 'lucide-react';
import { Avatar, Card, CardHeader, EmptyState, ErrorState, Input, PageHeader, Skeleton } from '../components/ui';
import { DuelChart } from '../components/charts';
import { useCompare, useSearch } from '../lib/queries';
import { useDebounced } from '../lib/hooks';
import { cn, fmt } from '../lib/utils';

function Picker({ label, value, onPick, other }) {
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const dq = useDebounced(q.trim(), 200);
  const { data } = useSearch(dq);
  return (
    <div className="relative flex-1">
      <p className="mb-1.5 text-[13px] text-fg2">{label}</p>
      <div className="relative"><Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><Input className="pl-9 font-mono" placeholder="GitHub username" value={open ? q : value || q} onFocus={() => { setOpen(true); setQ(''); }} onBlur={() => setTimeout(() => setOpen(false), 150)} onChange={(e) => setQ(e.target.value)} aria-label={label} /></div>
      {open && dq && (
        <div className="absolute left-0 right-0 top-[68px] z-20 rounded-xl border border-line bg-card p-1 shadow-lg shadow-black/20">
          {data?.items?.filter((u) => u.username !== other).map((u) => <button key={u.username} onMouseDown={() => { onPick(u.username); setOpen(false); setQ(''); }} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-raised"><Avatar src={u.avatar} name={u.name} size={24} /><span className="text-sm text-fg">{u.name}</span><span className="font-mono text-xs text-muted">@{u.username}</span></button>)}
          {!data?.items?.length && <p className="p-3 text-[13px] text-muted">No matches</p>}
        </div>)}
    </div>
  );
}

const ROWS = [
  ['Total score', (d) => d.developer.score], ['Global rank', (d) => d.ranks.global, true], ['Commits', (d) => d.stats.totalCommits], ['Pull requests', (d) => d.stats.totalPullRequests], ['Merged PRs', (d) => d.stats.mergedPullRequests],
  ['Reviews', (d) => d.stats.totalReviews], ['Contributions', (d) => d.stats.totalContributions], ['Repositories', (d) => d.stats.totalRepositories], ['Stars received', (d) => d.stats.totalStars], ['Consistency', (d) => d.stats.consistency, false, '%'], ['Longest streak', (d) => d.stats.longestStreak],
];

export default function Compare() {
  const [sp, setSp] = useSearchParams();
  const a = sp.get('a') || ''; const b = sp.get('b') || '';
  const { data, isLoading, error, refetch } = useCompare(a, b);
  const setUser = (k) => (u) => setSp((p) => { const n = new URLSearchParams(p); n.set(k, u); return n; });
  const [A, B] = data?.developers || [];
  let history = [];
  if (A && B) {
    const m = new Map(); A.history.forEach((h) => m.set(h.date, { date: h.date, a: h.score, ar: h.rank }));
    B.history.forEach((h) => m.set(h.date, { ...(m.get(h.date) || { date: h.date }), b: h.score, br: h.rank }));
    history = [...m.values()].sort((x, y) => x.date.localeCompare(y.date));
  }
  return (
    <div>
      <PageHeader title="Compare developers" text="Put two developers side by side" />
      <Card className="mb-4 p-5"><div className="flex flex-col gap-4 sm:flex-row"><Picker label="Developer one" value={a} onPick={setUser('a')} other={b} /><Picker label="Developer two" value={b} onPick={setUser('b')} other={a} /></div></Card>
      {!a || !b || a === b ? <Card><EmptyState icon={GitCompareArrows} title="Choose two developers" text={a === b && a ? 'Pick two different developers.' : 'Search for a username in each field to start.'} /></Card>
        : isLoading ? <Skeleton className="h-96" /> : error ? <ErrorState error={error} onRetry={refetch} />
        : (<div className="space-y-4">
          <Card>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-line p-5">
              {[A, B].map((d, i) => <div key={i} className={cn('flex items-center gap-3', i === 1 && 'flex-row-reverse text-right')}><Avatar src={d.developer.avatar} name={d.developer.name} size={48} /><div className="min-w-0"><p className="truncate text-sm font-medium">{d.developer.name}</p><p className="truncate font-mono text-xs text-muted">@{d.developer.username}</p></div></div>).reduce((acc, el, i) => (i === 0 ? [el] : [...acc, <span key="vs" className="font-mono text-xs text-muted">vs</span>, el]), [])}
            </div>
            {ROWS.map(([label, get, lowerWins, suffix = '']) => {
              const x = get(A) || 0, y = get(B) || 0; const win = x === y ? 0 : (lowerWins ? (x && (!y || x < y) ? 1 : 2) : x > y ? 1 : 2); const max = Math.max(x, y, 1);
              return (
                <div key={label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-line px-5 py-3 last:border-0">
                  {[[x, 1], [y, 2]].map(([v, side]) => (
                    <div key={side} className={cn('flex items-center gap-3', side === 2 ? 'flex-row' : 'flex-row-reverse')}>
                      <span className={cn('num w-20 font-mono text-sm', side === 1 ? 'text-right' : 'text-left', win === side ? 'text-accent' : 'text-fg2')}>{lowerWins ? (v ? `#${v}` : '–') : fmt(v)}{suffix}</span>
                      <div className={cn('h-1 flex-1 rounded-full bg-raised', side === 1 && 'rotate-180')}><div className={cn('h-full rounded-full', win === side ? 'bg-accent' : 'bg-fg2/40')} style={{ width: `${lowerWins ? (v ? (1 - v / (Math.max(x, y) + 1)) * 100 : 0) : (v / max) * 100}%` }} /></div>
                    </div>)).reduce((acc, el, i) => (i === 0 ? [el] : [...acc, <span key="l" className="w-28 text-center text-[13px] text-muted">{label}</span>, el]), [])}
                </div>);
            })}
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardHeader title="Score history" hint={<span className="flex flex-wrap items-center gap-x-4 gap-y-1"><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-accent" />{A.developer.name}</span><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-fg2" />{B.developer.name}</span></span>} /><div className="px-3 pb-4 pt-3"><DuelChart data={history} names={[A.developer.name, B.developer.name]} dataKeys={['a', 'b']} /></div></Card>
            <Card><CardHeader title="Rank history" hint="Lower is better" /><div className="px-3 pb-4 pt-3"><DuelChart data={history} names={[A.developer.name, B.developer.name]} dataKeys={['ar', 'br']} reverse unit="" /></div></Card>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[A, B].map((d) => (
              <Card key={d.developer.username}><CardHeader title={`${d.developer.name}: languages`} />
                <ul className="space-y-2.5 p-5">{d.languageStats.slice(0, 5).map((l) => { const t = d.languageStats.reduce((s, x) => s + x.bytes, 0) || 1; return <li key={l.name} className="flex items-center justify-between text-[13px]"><span className="text-fg2">{l.name}</span><span className="num font-mono text-muted">{Math.round((l.bytes / t) * 100)}%</span></li>; })}{!d.languageStats.length && <p className="text-[13px] text-muted">No language data</p>}</ul></Card>))}
          </div>
        </div>)}
    </div>
  );
}
