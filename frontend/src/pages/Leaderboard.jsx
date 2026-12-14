import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { RankMark, PLACE } from '../components/RankMark';
import { SeasonBanner } from '../components/SeasonBanner';
import { Avatar, Button, Card, EmptyState, ErrorState, Input, PageHeader, RankMove, Select, Skeleton } from '../components/ui';
import { useDebounced } from '../lib/hooks';
import { useLeaderboard, usePlatformStats } from '../lib/queries';
import { cn, fmt } from '../lib/utils';

export const CATEGORIES = [
  { id: 'global', label: 'Global', metric: 'Score' }, { id: 'weekly', label: 'Weekly', metric: 'Score' }, { id: 'monthly', label: 'Monthly', metric: 'Score' }, { id: 'season', label: 'Season', metric: 'Score' }, { id: 'all-time', label: 'All-time', metric: 'Score' },
  { id: 'consistency', label: 'Most consistent', metric: 'Active days' }, { id: 'open-source', label: 'Open source', metric: 'External PRs' }, { id: 'reviewers', label: 'Reviewers', metric: 'Reviews' }, { id: 'rising', label: 'Rising', metric: 'Weekly gain' },
];
const PERIOD_TO_CAT = { all: 'all-time', month: 'monthly', week: 'weekly' };

export function Podium({ entries, category }) {
  if (entries.length < 3) return null;
  const order = [entries[1], entries[0], entries[2]];
  return (
    <div className="mb-4 grid grid-cols-3 items-end gap-3">
      {order.map((e) => {
        const first = e.rank === 1;
        return (
          <Link key={e.username} to={`/developer/${e.username}`} className={cn('group rounded-xl border bg-card p-4 text-center transition-colors hover:bg-raised sm:p-5', first ? 'border-accent/40 pb-8 pt-7 sm:pb-9' : 'border-line')}>
            <div className="flex justify-center"><RankMark rank={e.rank} size={first ? 22 : 18} className={cn('text-xs', first ? 'text-fg' : 'text-fg2')} /></div>
            <Avatar src={e.avatar} name={e.name} size={first ? 64 : 48} className="mx-auto mt-3" ring={PLACE[e.rank].color} />
            <p className="mt-3 truncate text-sm font-medium text-fg">{e.name}</p>
            <p className="truncate font-mono text-xs text-muted">@{e.username}</p>
            <p className={cn('num mt-3 font-medium text-fg', first ? 'text-3xl' : 'text-xl')}>{category.metric === 'Score' ? fmt(e.score) : e.metric}</p>
            <p className="text-xs text-muted">{category.metric === 'Score' ? 'points' : category.metric.toLowerCase()}</p>
          </Link>
        );
      })}
    </div>
  );
}

export default function Leaderboard() {
  const [sp, setSp] = useSearchParams();
  const cat = sp.get('c') || 'global'; const page = Number(sp.get('page') || 1);
  const language = sp.get('language') || ''; const country = sp.get('country') || '';
  const [search, setSearch] = useState(sp.get('q') || ''); const dq = useDebounced(search.trim(), 300);
  const season = sp.get('season') || '';
  const category = CATEGORIES.find((c) => c.id === cat) || CATEGORIES[0];
  const params = { page, limit: 20, ...(cat === 'season' && season && { season }), ...(language && { language }), ...(country && { country }), ...(dq && { search: dq }) };
  const { data, error, isLoading, isFetching, refetch } = useLeaderboard(cat, params);
  const stats = usePlatformStats().data;
  const set = (patch) => setSp((p) => { const n = new URLSearchParams(p); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); if (!('page' in patch)) n.delete('page'); return n; }, { replace: true });
  const scoreCat = ['global', 'weekly', 'monthly', 'all-time'].includes(cat);
  const period = cat === 'weekly' ? 'week' : cat === 'monthly' ? 'month' : 'all';
  const showPodium = page === 1 && !dq && data?.entries?.length >= 3;
  const rows = data?.entries ? (showPodium ? data.entries.slice(3) : data.entries) : [];

  return (
    <div>
      <PageHeader title="Leaderboard" text="Ranked by points from verified GitHub activity" />
      <div className="scroll-thin -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {CATEGORIES.map((c) => <button key={c.id} onClick={() => set({ c: c.id === 'global' ? '' : c.id })} className={cn('h-8 shrink-0 rounded-lg px-3 text-[13px] transition-colors', c.id === cat ? 'bg-raised text-fg ring-1 ring-line' : 'text-fg2 hover:bg-raised/60 hover:text-fg')}>{c.label}</button>)}
      </div>
      {cat === 'season' && <SeasonBanner selected={season} onSelect={(k) => set({ season: k })} />}
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1 sm:max-w-xs"><Search size={16} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><Input className="pl-9" placeholder="Search developers" value={search} onChange={(e) => { setSearch(e.target.value); set({ q: e.target.value.trim() }); }} aria-label="Search developers" /></div>
        <Select value={language} onChange={(e) => set({ language: e.target.value })} aria-label="Language"><option value="">All languages</option>{stats?.languages?.map((l) => <option key={l}>{l}</option>)}</Select>
        <Select value={country} onChange={(e) => set({ country: e.target.value })} aria-label="Country"><option value="">All countries</option>{stats?.countries?.map((l) => <option key={l}>{l}</option>)}</Select>
        {scoreCat && <Select value={period} onChange={(e) => set({ c: PERIOD_TO_CAT[e.target.value] === 'all-time' ? 'all-time' : PERIOD_TO_CAT[e.target.value] })} aria-label="Period"><option value="all">All time</option><option value="month">Past 30 days</option><option value="week">Past 7 days</option></Select>}
      </div>

      {isLoading ? <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        : error ? <ErrorState error={error} onRetry={refetch} />
        : !data.entries.length ? <Card><EmptyState title="No developers match" text="Try removing a filter or searching for a different name." action={<Button onClick={() => { setSearch(''); setSp({}); }}>Clear filters</Button>} /></Card>
        : (<>
          {showPodium && <Podium entries={data.entries} category={category} />}
          <Card className={cn('overflow-hidden transition-opacity', isFetching && 'opacity-70')}>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[720px] text-sm">
                <thead><tr className="border-b border-line text-left text-[13px] text-muted">
                  <th className="w-16 py-3 pl-5 font-normal">Rank</th><th className="w-16 font-normal">Move</th><th className="font-normal">Developer</th>
                  <th className="px-3 text-right font-normal">{category.metric === 'Score' ? 'Score' : category.metric}</th><th className="hidden px-3 text-right font-normal sm:table-cell">Commits</th><th className="hidden px-3 text-right font-normal sm:table-cell">PRs</th><th className="hidden px-5 text-right font-normal md:table-cell">Contributions</th>
                </tr></thead>
                <tbody>
                  {rows.map((e) => { const mine = data.me?.username === e.username; return (
                    <tr key={e.username} className={cn('border-b border-line last:border-0 transition-colors hover:bg-raised/60', mine && 'bg-accent-soft')}>
                      <td className="num py-3 pl-5 font-mono text-fg">{mine && <span className="mr-1.5 inline-block h-3 w-0.5 -translate-y-px rounded bg-accent align-middle" />}<RankMark rank={e.rank} size={14} /></td>
                      <td><RankMove value={e.movement} /></td>
                      <td><Link to={`/developer/${e.username}`} className="flex min-w-0 items-center gap-3"><Avatar src={e.avatar} name={e.name} size={32} /><span className="min-w-0 leading-tight"><span className="block truncate text-fg hover:underline">{e.name}{mine && <span className="ml-2 text-xs text-accent">You</span>}</span><span className="block truncate font-mono text-xs text-muted">@{e.username}</span></span></Link></td>
                      <td className="num px-3 text-right font-mono text-fg">{category.metric === 'Score' ? fmt(e.score) : e.metric}</td>
                      <td className="num hidden px-3 text-right font-mono text-fg2 sm:table-cell">{fmt(e.commits)}</td>
                      <td className="num hidden px-3 text-right font-mono text-fg2 sm:table-cell">{fmt(e.pullRequests)}</td>
                      <td className="num hidden px-5 text-right font-mono text-fg2 md:table-cell">{fmt(e.contributions)}</td>
                    </tr>); })}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="mt-4 flex items-center justify-between">
            <p className="num text-[13px] text-muted">{fmt(data.total)} developers{data.me?.rank ? ` · You are #${data.me.rank}` : ''}</p>
            <div className="flex items-center gap-2">
              <Button size="sm" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })} aria-label="Previous page"><ChevronLeft size={16} strokeWidth={1.5} /></Button>
              <span className="num font-mono text-xs text-muted">{page} / {data.pages}</span>
              <Button size="sm" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })} aria-label="Next page"><ChevronRight size={16} strokeWidth={1.5} /></Button>
            </div>
          </div>
        </>)}
    </div>
  );
}
