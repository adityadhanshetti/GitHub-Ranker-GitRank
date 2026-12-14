import { Flame, Shield, ShieldCheck } from 'lucide-react';
import { Button, Card } from './ui';
import { useCheckIn, useCheckInAction } from '../lib/queries';
import { errorMessage } from '../lib/api';
import { cn } from '../lib/utils';

const dayName = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' });

function Strip({ days }) {
  return (
    <ul className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1" aria-label="Last 14 days">
      {days.map((d) => (
        <li key={d.day} className="flex min-w-0 flex-col items-center gap-1.5" title={`${d.day}${d.state === 'restored' ? ' (restored)' : ''}`}>
          <span className={cn('flex size-3.5 items-center justify-center rounded-full border transition-colors',
            d.state === 'in' && 'border-accent bg-accent', d.state === 'restored' && 'border-accent bg-transparent',
            d.state === 'today' && 'border-fg2 bg-transparent', d.state === 'missed' && 'border-line bg-raised')}>
            {d.state === 'restored' && <Shield size={8} strokeWidth={2} className="text-accent" />}
            <span className="sr-only">{d.state}</span>
          </span>
          <span className="font-mono text-[10px] text-muted">{dayName(d.day)}</span>
        </li>
      ))}
    </ul>
  );
}

export function RestorePips({ left, total }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${left} of ${total} restores left this month`}>
      {Array.from({ length: total }, (_, i) => i < left ? <ShieldCheck key={i} size={16} strokeWidth={1.5} className="text-accent" /> : <Shield key={i} size={16} strokeWidth={1.5} className="text-muted/50" />)}
    </span>
  );
}

export default function CheckInCard({ className }) {
  const { data: c, isLoading } = useCheckIn();
  const act = useCheckInAction();
  if (isLoading || !c) return <Card className={cn('h-44 animate-pulse', className)} />;
  const run = (restore) => act.mutate(restore);
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted">Daily check-in</p>
          <p className="mt-1 flex items-baseline gap-2"><Flame size={20} strokeWidth={1.5} className={c.streak && !c.streakAtRisk ? 'text-accent' : 'text-muted'} /><span className="num text-3xl font-medium tracking-tight">{c.streak}</span><span className="text-sm text-fg2">{c.streak === 1 ? 'day' : 'days'}</span></p>
        </div>
        <div className="text-right"><RestorePips left={c.restoresLeft} total={c.restoresPerMonth} /><p className="mt-1 text-xs text-muted">{c.restoresLeft} restore{c.restoresLeft === 1 ? '' : 's'} left</p></div>
      </div>

      <div className="mt-4"><Strip days={c.days} /></div>

      <div className="mt-4">
        {c.checkedToday ? (
          <p className="text-[13px] text-fg2">Checked in today. Longest streak {c.longest} days.</p>
        ) : c.streakAtRisk && c.canRestore ? (
          <div>
            <p className="text-[13px] text-fg2">You missed {c.missed} day{c.missed > 1 ? 's' : ''}. Use {c.restoreCost} restore{c.restoreCost > 1 ? 's' : ''} to keep your {c.streak}-day streak.</p>
            <div className="mt-3 flex gap-2"><Button variant="primary" size="sm" loading={act.isPending} onClick={() => run(true)}>Restore streak</Button><Button size="sm" disabled={act.isPending} onClick={() => run(false)}>Start over</Button></div>
          </div>
        ) : (
          <div>
            {c.streakAtRisk && <p className="mb-3 text-[13px] text-fg2">Your {c.streak}-day streak ended after {c.missed} missed days{c.restoresLeft < c.missed ? ' and there are not enough restores left' : ''}. Start a new one.</p>}
            <Button variant="primary" size="sm" loading={act.isPending} onClick={() => run(false)}>Check in</Button>
          </div>
        )}
        {act.isError && <p className="mt-2 text-[13px] text-neg">{errorMessage(act.error)}</p>}
      </div>
    </Card>
  );
}
