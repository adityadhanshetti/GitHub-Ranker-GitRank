import { Card, ErrorState, PageHeader, ProgressBar, Skeleton } from '../components/ui';
import { BadgeIcon } from '../components/bits';
import { useMyAchievements } from '../lib/queries';
import { cn, fmt, shortDate } from '../lib/utils';

export default function Achievements() {
  const { data, isLoading, error, refetch } = useMyAchievements();
  if (isLoading) return <div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-64" /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const unlocked = data.items.filter((i) => i.unlocked).length;
  return (
    <div>
      <PageHeader title="Achievements" text={`${unlocked} of ${data.items.length} unlocked`} />
      <Card className="mb-4 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-[13px] text-muted">Level</p><p className="num text-5xl font-medium tracking-tight">{data.level}</p></div>
          <p className="num font-mono text-sm text-fg2">{fmt(data.xp)} / {fmt(data.next)} XP</p>
        </div>
        <ProgressBar value={data.progress} className="mt-4" />
        <p className="mt-2 text-xs text-muted">XP comes from unlocked badges and one tenth of your score.</p>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {data.items.map((a) => (
          <Card key={a.key} className={cn('p-5', !a.unlocked && 'bg-transparent')}>
            <div className="flex items-start gap-3">
              <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', a.unlocked ? 'bg-accent-soft text-accent' : 'bg-raised text-muted')}><BadgeIcon name={a.icon} /></span>
              <div className="min-w-0"><p className={cn('text-sm font-medium', a.unlocked ? 'text-fg' : 'text-fg2')}>{a.name}</p><p className="mt-0.5 text-[13px] text-muted">{a.description}</p></div>
            </div>
            <div className="mt-4">
              {a.unlocked ? <p className="num font-mono text-xs text-muted">Unlocked {shortDate(a.unlockedAt)} · +{a.points} XP</p> : (<>
                <ProgressBar value={a.progress.ratio} /><p className="num mt-2 font-mono text-xs text-muted">{fmt(a.progress.value)} / {fmt(a.progress.target)}</p></>)}
            </div>
          </Card>))}
      </div>
    </div>
  );
}
