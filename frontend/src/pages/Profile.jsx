import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink, GitCompareArrows, Link2, MapPin, Share2, Star, GitFork } from 'lucide-react';
import { Avatar, Button, Card, CardHeader, EmptyState, ErrorState, Segmented, Skeleton } from '../components/ui';
import { Skyline } from '../components/Skyline';
import { HistoryChart } from '../components/charts';
import { EVENT_ICON, Stat } from '../components/bits';
import { BadgeMedal } from '../components/BadgeMedal';
import ShareDialog from '../components/ShareDialog';
import { coverStyle, themeVars } from '../lib/themes';
import { useTheme } from '../lib/theme.jsx';
import { useDeveloper, useDeveloperActivities } from '../lib/queries';
import { useQuery } from '@tanstack/react-query';
import { get } from '../lib/api';
import { fmt, shortDate, timeAgo } from '../lib/utils';

export default function Profile() {
  const { username } = useParams();
  const { data, isLoading, error, refetch } = useDeveloper(username);
  const acts = useDeveloperActivities(username, { limit: 8, page: 1 });
  const stats = useQuery({ queryKey: ['dev-stats', username], queryFn: () => get(`/developers/${username}/stats`), enabled: !!username });
  const [hist, setHist] = useState('score');
  const [share, setShare] = useState(false);
  const { theme: mode } = useTheme();

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-48" /><Skeleton className="h-28" /><Skeleton className="h-60" /></div>;
  if (error) return error.response?.status === 404
    ? <Card><EmptyState title="Developer not found" text={`No public profile exists for @${username}.`} action={<Button to="/leaderboard">Browse the leaderboard</Button>} /></Card>
    : <ErrorState error={error} onRetry={refetch} />;

  const { developer: d, stats: s, ranks, repositories, history, badges, level } = data;
  const th = data.theme;
  const langs = stats.data?.languages || []; const total = langs.reduce((x, l) => x + l.bytes, 0) || 1;
  return (
    <div className="space-y-4" style={themeVars(th, mode)}>
      <ShareDialog username={d.username} open={share} onClose={() => setShare(false)} />
      <Card className="overflow-hidden">
        <div className="h-28 border-b border-line" style={coverStyle(th.pattern, mode, th.accent[mode])} />
        <div className="px-5 pb-5 sm:px-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <Avatar src={d.avatar} name={d.name} size={80} className="ring-4 ring-card" />
            <div className="flex gap-2">
              <Button onClick={() => setShare(true)}><Share2 size={16} strokeWidth={1.5} />Share</Button>
              <Button to={`/compare?a=${d.username}`}><GitCompareArrows size={16} strokeWidth={1.5} />Compare</Button>
              <a href={`https://github.com/${d.username}`} target="_blank" rel="noreferrer noopener" className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-raised px-4 text-sm font-medium text-fg transition-colors hover:bg-line"><ExternalLink size={16} strokeWidth={1.5} />GitHub</a>
            </div>
          </div>
          <h1 className="mt-4 text-2xl font-medium tracking-tight">{d.name}</h1>
          <p className="font-mono text-[13px] text-muted">@{d.username}</p>
          {d.bio && <p className="mt-3 max-w-2xl text-sm text-fg2">{d.bio}</p>}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
            {d.location && <span className="flex items-center gap-1.5"><MapPin size={14} strokeWidth={1.5} />{d.location}</span>}
            {d.portfolio && <a href={d.portfolio} target="_blank" rel="noreferrer noopener" className="flex items-center gap-1.5 hover:text-fg"><Link2 size={14} strokeWidth={1.5} />{d.portfolio.replace(/^https?:\/\//, '')}</a>}
            <span>Level {level.level}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 divide-x divide-y divide-line border-t border-line sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
          <Stat label="Developer score" value={fmt(d.score)} />
          <Stat label="Global rank" value={ranks.global ? `#${ranks.global}` : '–'} />
          <Stat label="Weekly rank" value={ranks.weekly ? `#${ranks.weekly}` : '–'} />
          <Stat label="Monthly rank" value={ranks.monthly ? `#${ranks.monthly}` : '–'} />
          <Stat label="Contributions" value={fmt(s.totalContributions)} />
        </div>
      </Card>

      {stats.data?.calendar?.length ? <Skyline calendar={stats.data.calendar} palette={th.ramp} defaultView="2d" /> : <Card><CardHeader title="Contributions" /><EmptyState title="No contribution data yet" /></Card>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Ranking history" hint="Daily snapshots" action={<Segmented value={hist} onChange={setHist} options={[{ value: 'score', label: 'Score' }, { value: 'rank', label: 'Rank' }]} />} />
          <div className="px-3 pb-4 pt-3">{history.length > 1 ? <HistoryChart data={history} dataKey={hist} reverse={hist === 'rank'} unit={hist === 'rank' ? '' : 'pts'} /> : <EmptyState title="Not enough history yet" text="Snapshots are recorded once a day." />}</div>
        </Card>
        <Card>
          <CardHeader title="Languages" />
          <div className="p-5">{langs.length ? <ul className="space-y-3">{langs.slice(0, 6).map((l, i) => (
            <li key={l.name}><div className="mb-1.5 flex justify-between text-[13px]"><span className="text-fg2">{l.name}</span><span className="num font-mono text-muted">{Math.round((l.bytes / total) * 100)}%</span></div><div className="h-1 rounded-full bg-raised"><div className="h-full rounded-full bg-fg" style={{ width: `${(l.bytes / total) * 100}%`, opacity: Math.max(0.25, 0.9 - i * 0.12) }} /></div></li>))}</ul> : <EmptyState title="No language data" />}</div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader title="Popular repositories" />
          <ul className="mt-3 divide-y divide-line border-t border-line">{repositories.length ? repositories.map((r) => (
            <li key={r.githubRepositoryId} className="px-5 py-3"><a href={r.url} target="_blank" rel="noreferrer noopener" className="font-mono text-sm text-fg hover:underline">{r.name}</a>
              <p className="mt-0.5 line-clamp-1 text-[13px] text-muted">{r.description || 'No description'}</p>
              <p className="num mt-1.5 flex gap-4 font-mono text-xs text-muted"><span>{r.language || '—'}</span><span className="flex items-center gap-1"><Star size={12} strokeWidth={1.5} />{fmt(r.stars)}</span><span className="flex items-center gap-1"><GitFork size={12} strokeWidth={1.5} />{fmt(r.forks)}</span></p></li>)) : <li><EmptyState title="No public repositories" /></li>}</ul></Card>
        <Card><CardHeader title="Recent activity" />
          <ul className="mt-3 divide-y divide-line border-t border-line">{acts.data?.items?.length ? acts.data.items.map((i) => { const I = EVENT_ICON[i.eventType]; return (
            <li key={i._id} className="flex items-center gap-3 px-5 py-3"><I size={16} strokeWidth={1.5} className="shrink-0 text-muted" /><span className="min-w-0 flex-1 truncate text-sm text-fg2">{i.description}</span><span className="text-xs text-muted">{timeAgo(i.activityDate)}</span></li>); }) : <li><EmptyState title="No recent activity" /></li>}</ul></Card>
      </div>

      <Card><CardHeader title="Badges" hint={`${badges.length} unlocked`} />
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">{badges.length ? badges.map((b) => (
          <div key={b.key} className="flex items-center gap-3 rounded-lg border border-line p-3"><BadgeMedal icon={b.icon} tier={b.tier} size={48} /><div className="min-w-0"><p className="text-sm text-fg">{b.name}</p><p className="truncate text-xs text-muted">{shortDate(b.unlockedAt)} · {b.description}</p></div></div>)) : <p className="col-span-full text-[13px] text-muted">No badges yet</p>}</div></Card>
      <p className="text-center text-xs text-muted">Looking for a rival? <Link className="underline hover:text-fg" to={`/compare?a=${d.username}`}>Compare @{d.username}</Link></p>
    </div>
  );
}
