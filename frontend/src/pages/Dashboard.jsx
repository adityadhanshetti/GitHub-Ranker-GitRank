import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, RefreshCw, Share2 } from 'lucide-react';
import { Button, Card, CardHeader, Delta, EmptyState, ErrorState, PageHeader, ProgressBar, Skeleton } from '../components/ui';
import { Skyline } from '../components/Skyline';
import CheckInCard from '../components/CheckInCard';
import ShareDialog from '../components/ShareDialog';
import { useState } from 'react';
import { TrendChart, WeeklyBars } from '../components/charts';
import { EVENT_ICON, EVENT_LABEL, Stat } from '../components/bits';
import { BadgeMedal } from '../components/BadgeMedal';
import { useAnalytics, useMe, useMyActivity, useOverview, useSync } from '../lib/queries';
import { fmt, pctChange, shortDate, timeAgo } from '../lib/utils';

function Loading() {
  return <div className="space-y-4"><Skeleton className="h-40 w-full" /><Skeleton className="h-28 w-full" /><Skeleton className="h-80 w-full" /></div>;
}

export default function Dashboard() {
  const qc = useQueryClient();
  const { data: me } = useMe({ refetchInterval: (q) => (q.state.data?.sync?.status === 'syncing' ? 3000 : false) });
  const ov = useOverview(); const an = useAnalytics(); const act = useMyActivity({ limit: 8, page: 1 });
  const sync = useSync();
  const [share, setShare] = useState(false);
  const syncing = me?.sync?.status === 'syncing' || sync.isPending;

  // when a sync finishes, refetch everything that depends on it
  useEffect(() => { if (me?.sync?.status === 'idle') qc.invalidateQueries({ predicate: (q) => ['overview', 'analytics', 'my-activity'].includes(q.queryKey[0]) }); }, [me?.sync?.lastSyncedAt, me?.sync?.status, qc]);

  if (ov.isLoading || an.isLoading) return <Loading />;
  if (ov.error) return <ErrorState error={ov.error} onRetry={ov.refetch} />;
  const o = ov.data; const s = o.stats; const a = an.data;
  const delta = pctChange(o.comparison.weeklyPoints, o.comparison.previousWeekPoints);
  const neverSynced = !s.lastSyncedAt;
  const breakdown = Object.entries(o.breakdown.breakdown).sort((x, y) => y[1].points - x[1].points);
  const maxPts = breakdown[0]?.[1].points || 1;
  const langs = a?.languages || [];

  return (
    <div className="space-y-4">
      <PageHeader title="Overview" text={s.lastSyncedAt ? `Synced ${timeAgo(s.lastSyncedAt)}` : 'Not synced yet'}
        action={<div className="flex gap-2"><Button onClick={() => setShare(true)}><Share2 size={16} strokeWidth={1.5} />Share</Button><Button onClick={() => sync.mutate()} loading={syncing} disabled={syncing}><RefreshCw size={16} strokeWidth={1.5} className={syncing ? 'hidden' : ''} />{syncing ? 'Syncing' : 'Sync GitHub'}</Button></div>} />
      <ShareDialog username={me?.user?.username} open={share} onClose={() => setShare(false)} />

      {(me?.sync?.status === 'error' || sync.isError) && (
        <div className="rounded-xl border border-neg/30 bg-neg/10 px-4 py-3 text-sm text-fg">{me?.sync?.error || sync.error?.response?.data?.error?.message || 'Sync failed'}. Your last good data is still shown.</div>
      )}
      {me?.sync?.limited && <p className="rounded-xl border border-line px-4 py-3 text-[13px] text-fg2">Private contribution data is limited. Only public activity is scored unless you enable private contributions in your GitHub profile settings.</p>}
      {neverSynced && !syncing && <Card><EmptyState title="No GitHub data yet" text="Run your first sync to pull your repositories, pull requests and reviews." action={<Button variant="primary" onClick={() => sync.mutate()}>Sync GitHub</Button>} /></Card>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-6 p-6">
            <div>
              <p className="text-[13px] text-muted">Developer score</p>
              <p className="num mt-1 text-6xl font-medium tracking-tight text-fg">{fmt(o.score)}</p>
              <div className="mt-2"><Delta value={delta} compare="vs last week" /></div>
            </div>
            <dl className="grid grid-cols-3 gap-8 text-right sm:gap-10">
              {[['Global', o.ranks.global], ['Weekly', o.ranks.weekly], ['Monthly', o.ranks.monthly]].map(([l, v]) => (
                <div key={l}><dt className="text-[13px] text-muted">{l} rank</dt><dd className="num mt-1 font-mono text-2xl text-fg">{v ? `#${v}` : '–'}</dd></div>))}
            </dl>
          </div>
          <div className="border-t border-line px-6 py-4">
            <div className="mb-2 flex items-center justify-between text-[13px]"><span className="text-fg">Level {o.level.level}</span><span className="num font-mono text-muted">{fmt(o.level.xp)} / {fmt(o.level.next)} XP</span></div>
            <ProgressBar value={o.level.progress} />
          </div>
        </Card>
        <div className="min-w-0 space-y-4">
        <CheckInCard />
        <Card className="p-5">
          <p className="text-[13px] text-muted">Next achievement</p>
          {o.nextAchievement ? (
            <Link to="/achievements" className="mt-3 block">
              <div className="flex items-center gap-3"><BadgeMedal icon={o.nextAchievement.icon} tier={o.nextAchievement.tier} locked size={44} /><div><p className="text-sm text-fg">{o.nextAchievement.name}</p><p className="text-[13px] text-muted">{o.nextAchievement.description}</p></div></div>
              <ProgressBar value={o.nextAchievement.progress.ratio} className="mt-4" />
              <p className="num mt-2 font-mono text-xs text-muted">{fmt(o.nextAchievement.progress.value)} / {fmt(o.nextAchievement.progress.target)}</p>
            </Link>) : <p className="mt-3 text-sm text-fg2">Every achievement unlocked.</p>}
        </Card>
        </div>
      </div>

      <Card>
        <div className="grid grid-cols-2 divide-x divide-y divide-line sm:grid-cols-3 lg:grid-cols-5 [&>*]:border-line">
          {[['Contributions', s.totalContributions], ['Commits', s.totalCommits], ['Pull requests', s.totalPullRequests], ['Merged PRs', s.mergedPullRequests], ['Closed issues', s.closedIssues],
            ['Open source', s.externalMergedPullRequests], ['Repositories', s.totalRepositories], ['Stars received', s.totalStars], ['Followers', s.followers], ['Consistency', `${s.consistency || 0}%`]].map(([l, v], i) => (
            <Stat key={l} label={l} value={typeof v === 'string' ? v : fmt(v)} className={i === 0 || i === 5 ? 'border-l-0' : ''} />))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col lg:col-span-2">
          <CardHeader title="Points per day" hint="Last 30 days" />
          <div className="min-h-[300px] flex-1 px-3 pb-4 pt-3">{a?.trend?.length ? <TrendChart data={a.trend} height="100%" /> : <EmptyState title="No activity in the last 30 days" />}</div>
        </Card>
        <Card>
          <CardHeader title="How you earned your score" hint="Points by activity" />
          <ul className="space-y-3.5 p-5">
            {breakdown.length ? breakdown.map(([k, v]) => (
              <li key={k}>
                <div className="mb-1.5 flex items-baseline justify-between text-[13px]"><span className="text-fg2">{EVENT_LABEL[k] || k}</span><span className="num font-mono text-fg">{fmt(v.points)}</span></div>
                <div className="h-1 rounded-full bg-raised"><div className="h-full rounded-full bg-fg2/60" style={{ width: `${(v.points / maxPts) * 100}%` }} /></div>
                <p className="num mt-1 font-mono text-[11px] text-muted">{fmt(v.count)} counted{v.capped > 0 ? ` · ${fmt(v.capped)} over daily limits` : ''}</p>
              </li>)) : <p className="text-[13px] text-muted">Nothing scored yet</p>}
          </ul>
        </Card>
      </div>

      {a?.calendar?.length ? <Skyline calendar={a.calendar} defaultView="2d" /> : <Card><CardHeader title="Contributions" /><EmptyState title="No contribution data" text="Sync GitHub to load your calendar." /></Card>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Weekly points" hint="Last 12 weeks" />
          <div className="px-3 pb-4 pt-3">{a?.weekly?.length ? <WeeklyBars data={a.weekly} /> : <EmptyState title="No weekly data" />}</div>
        </Card>
        <Card>
          <CardHeader title="Languages" hint="Share of code in your own repositories" />
          <div className="p-5">
            {langs.length ? (<>
              <div className="flex h-2 overflow-hidden rounded-full bg-raised">{langs.slice(0, 6).map((l, i) => <div key={l.name} style={{ width: `${l.share}%`, background: 'var(--fg)', opacity: Math.max(0.15, 0.9 - i * 0.15) }} title={l.name} />)}</div>
              <ul className="mt-4 space-y-2">{langs.slice(0, 6).map((l, i) => <li key={l.name} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2 text-fg2"><i className="size-2 rounded-full bg-fg" style={{ opacity: Math.max(0.15, 0.9 - i * 0.15) }} />{l.name}</span><span className="num font-mono text-muted">{l.share}%</span></li>)}</ul>
            </>) : <EmptyState title="No language data" />}
          </div>
        </Card>
        <Card>
          <CardHeader title="Monthly activity" hint="Points and events" />
          <table className="mt-3 w-full text-[13px]">
            <thead><tr className="text-left text-muted"><th className="px-5 py-2 font-normal">Month</th><th className="px-2 py-2 text-right font-normal">Events</th><th className="px-5 py-2 text-right font-normal">Points</th></tr></thead>
            <tbody>{[...(a?.monthly || [])].reverse().slice(0, 6).map((m, i) => (
              <tr key={m.month} className="border-t border-line"><td className="px-5 py-2 text-fg2">{new Date(m.month).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</td><td className="num px-2 py-2 text-right font-mono text-muted">{fmt(m.events)}</td><td className={`num px-5 py-2 text-right font-mono ${i === 0 ? 'text-accent' : 'text-fg'}`}>{fmt(m.points)}</td></tr>))}</tbody>
          </table>
        </Card>
      </div>

      <Card>
        <CardHeader title="Recent activity" action={<Button variant="ghost" size="sm" to="/feed">Public feed<ArrowUpRight size={14} strokeWidth={1.5} /></Button>} />
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {act.data?.items?.length ? act.data.items.map((i) => { const I = EVENT_ICON[i.eventType]; return (
            <li key={i._id} className="flex items-center gap-3 px-5 py-3"><I size={16} strokeWidth={1.5} className="shrink-0 text-muted" /><span className="min-w-0 flex-1 truncate text-sm text-fg2">{i.description}</span><span className="hidden font-mono text-xs text-muted sm:block">{i.repository}</span><span className="num w-14 text-right font-mono text-xs text-fg">{i.pointsAwarded ? `+${fmt(i.pointsAwarded)}` : '0'}</span><span className="w-16 text-right text-xs text-muted">{shortDate(i.activityDate)}</span></li>); })
            : <li><EmptyState title="No activity yet" /></li>}
        </ul>
      </Card>
    </div>
  );
}
