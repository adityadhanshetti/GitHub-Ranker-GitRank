import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, ErrorState, PageHeader, ProgressBar, Select, Skeleton } from '../components/ui';
import { BadgeMedal, TIER_META, TierLabel } from '../components/BadgeMedal';
import { useMyAchievements } from '../lib/queries';
import { cn, fmt, shortDate } from '../lib/utils';

const SORTS = { default: 'Default order', closest: 'Closest to unlocking', unlocked: 'Unlocked first' };

function Badge({ a }) {
  return (
    <Card className={cn('p-5', !a.unlocked && 'bg-transparent')}>
      <div className="flex items-start gap-4">
        <BadgeMedal icon={a.icon} tier={a.tier} locked={!a.unlocked} size={60} />
        <div className="min-w-0"><p className={cn('text-sm font-medium', a.unlocked ? 'text-fg' : 'text-fg2')}>{a.name}</p><p className="mt-0.5 text-[13px] text-muted">{a.description}</p><TierLabel tier={a.tier} percent={a.percent} className="mt-2" /></div>
      </div>
      <div className="mt-4">
        {a.unlocked ? <p className="num font-mono text-xs text-muted">Unlocked {shortDate(a.unlockedAt)} · +{a.points} XP</p> : (<>
          <ProgressBar value={a.progress.ratio} /><p className="num mt-2 flex justify-between font-mono text-xs text-muted"><span>{fmt(a.progress.value)} / {fmt(a.progress.target)}</span><span>+{a.points} XP</span></p></>)}
      </div>
    </Card>
  );
}

export default function Achievements() {
  const { data, isLoading, error, refetch } = useMyAchievements();
  const [sp, setSp] = useSearchParams();
  const cat = sp.get('c') || 'all'; const sort = sp.get('sort') || 'default';
  const set = (k, v, def) => setSp((p) => { const n = new URLSearchParams(p); v === def ? n.delete(k) : n.set(k, v); return n; }, { replace: true });

  const tabs = useMemo(() => {
    if (!data) return [];
    const mk = (key, label, blurb, items) => ({ key, label, blurb, total: items.length, done: items.filter((i) => i.unlocked).length });
    return [mk('all', 'All', 'Every badge across all categories', data.items), ...data.categories.map((c) => mk(c.key, c.label, c.blurb, data.items.filter((i) => i.category === c.key)))];
  }, [data]);

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-64" /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const current = tabs.find((t) => t.key === cat) || tabs[0];
  const sorter = { default: (a, b) => a.order - b.order, closest: (a, b) => (a.unlocked - b.unlocked) || (b.progress.ratio - a.progress.ratio), unlocked: (a, b) => (b.unlocked - a.unlocked) || (a.order - b.order) }[sort];
  const pick = (c) => data.items.filter((i) => i.category === c).sort(sorter);
  const groups = current.key === 'all' ? data.categories.map((c) => ({ ...c, items: pick(c.key) })) : [{ ...current, items: pick(current.key) }];
  const unlocked = data.items.filter((i) => i.unlocked).length;

  return (
    <div>
      <PageHeader title="Achievements" text={`${unlocked} of ${data.items.length} unlocked`} />
      <Card className="mb-6 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-[13px] text-muted">Level</p><p className="num text-5xl font-medium tracking-tight">{data.level}</p></div>
          <p className="num font-mono text-sm text-fg2">{fmt(data.xp)} / {fmt(data.next)} XP</p>
        </div>
        <ProgressBar value={data.progress} className="mt-4" />
        <p className="mt-2 text-xs text-muted">XP comes from unlocked badges, one tenth of your score and 2 XP per daily check-in.</p>
      </Card>

      <div className="scroll-thin -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="tablist" aria-label="Achievement categories">
        {tabs.map((t) => (
          <button key={t.key} role="tab" aria-selected={t.key === current.key} onClick={() => set('c', t.key, 'all')}
            className={cn('flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-[13px] transition-colors', t.key === current.key ? 'bg-raised text-fg ring-1 ring-line' : 'text-fg2 hover:bg-raised/60 hover:text-fg')}>
            {t.label}<span className={cn('num font-mono text-[11px]', t.done === t.total ? 'text-accent' : 'text-muted')}>{t.done}/{t.total}</span>
          </button>))}
      </div>

      <ul className="mb-5 flex flex-wrap gap-x-5 gap-y-1 text-xs" aria-label="Rarity tiers">
        {Object.entries(TIER_META).map(([k, m]) => <li key={k} className="flex items-center gap-1.5"><i className="size-2 rounded-full" style={{ background: m.text }} /><span className="text-fg2">{m.label}</span></li>)}
      </ul>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 sm:max-w-md">
          <p className="text-sm text-fg2">{current.blurb}</p>
          <ProgressBar value={current.total ? current.done / current.total : 0} className="mt-2" />
        </div>
        <Select value={sort} onChange={(e) => set('sort', e.target.value, 'default')} aria-label="Sort badges">{Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
      </div>

      <div className="space-y-8">
        {groups.map((g) => (
          <section key={g.key}>
            {current.key === 'all' && <div className="mb-3 flex items-baseline gap-3"><h2 className="text-sm font-medium text-fg">{g.label}</h2><span className="num font-mono text-xs text-muted">{g.items.filter((i) => i.unlocked).length}/{g.items.length}</span></div>}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{g.items.map((a) => <Badge key={a.key} a={a} />)}</div>
          </section>))}
      </div>
    </div>
  );
}
