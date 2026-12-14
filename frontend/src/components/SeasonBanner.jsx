import { Card, Select } from './ui';
import { useSeasons } from '../lib/queries';

const range = (a, b) => `${new Date(a).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })} – ${new Date(b).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}`;

/** Season header: name, countdown and a season picker. The podium below shows that season's champions. */
export function SeasonBanner({ selected, onSelect }) {
  const { data } = useSeasons();
  if (!data) return <Card className="mb-4 h-24 animate-pulse" />;
  const all = [data.current, ...data.past];
  const view = all.find((s) => s.key === selected) || data.current;
  const live = view.key === data.current.key;
  return (
    <Card className="mb-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted">{live ? 'Current season' : 'Past season'}</p>
          <h2 className="mt-1 text-lg font-medium tracking-tight">{view.name}</h2>
          <p className="mt-0.5 text-[13px] text-fg2">{range(view.start, view.end)}{live && <span className="num ml-2 font-mono text-muted">· {view.daysLeft} days left</span>}</p>
        </div>
        <Select value={view.key} onChange={(e) => onSelect(e.target.value === data.current.key ? '' : e.target.value)} aria-label="Season">
          {all.map((s) => <option key={s.key} value={s.key}>{s.name}{s.key === data.current.key ? ' (current)' : ''}</option>)}
        </Select>
      </div>
      <p className="mt-3 text-[13px] text-muted">Points earned inside the season only, so everyone starts level. Stars received are not counted.{live ? ' Final standings are saved when the season ends.' : ''}</p>
    </Card>
  );
}
