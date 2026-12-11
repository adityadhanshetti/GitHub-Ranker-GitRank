import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, MapPin, Search } from 'lucide-react';
import { Avatar, Button, Card, EmptyState, ErrorState, Input, PageHeader, Select, Skeleton } from '../components/ui';
import { useDebounced } from '../lib/hooks';
import { useDevelopers, usePlatformStats } from '../lib/queries';
import { fmt } from '../lib/utils';

export default function Discover() {
  const [search, setSearch] = useState(''); const [language, setLanguage] = useState(''); const [country, setCountry] = useState(''); const [page, setPage] = useState(1);
  const dq = useDebounced(search.trim(), 300);
  const { data, isLoading, error, refetch } = useDevelopers({ page, limit: 24, ...(dq && { search: dq }), ...(language && { language }), ...(country && { country }) });
  const stats = usePlatformStats().data;
  const reset = (fn) => (e) => { fn(e.target.value); setPage(1); };
  return (
    <div>
      <PageHeader title="Discover developers" text="Find people by language, country or name" />
      <div className="mb-5 flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1 sm:max-w-xs"><Search size={16} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><Input className="pl-9" placeholder="Search" value={search} onChange={reset(setSearch)} aria-label="Search" /></div>
        <Select value={language} onChange={reset(setLanguage)} aria-label="Language"><option value="">All languages</option>{stats?.languages?.map((l) => <option key={l}>{l}</option>)}</Select>
        <Select value={country} onChange={reset(setCountry)} aria-label="Country"><option value="">All countries</option>{stats?.countries?.map((l) => <option key={l}>{l}</option>)}</Select>
      </div>
      {isLoading ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36" />)}</div>
        : error ? <ErrorState error={error} onRetry={refetch} />
        : !data.items.length ? <Card><EmptyState title="No developers found" text="Nothing matches these filters." /></Card>
        : (<>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.items.map((d) => (
              <Link key={d.username} to={`/developer/${d.username}`} className="rounded-xl border border-line bg-card p-5 transition-colors hover:bg-raised">
                <div className="flex items-start gap-3"><Avatar src={d.avatar} name={d.name} size={44} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-fg">{d.name}</p><p className="truncate font-mono text-xs text-muted">@{d.username}</p></div><div className="text-right"><p className="num font-mono text-sm text-fg">#{d.rank}</p><p className="num text-xs text-muted">{fmt(d.score)} pts</p></div></div>
                <p className="mt-3 line-clamp-2 min-h-10 text-[13px] text-fg2">{d.bio || 'No bio yet'}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-muted">
                  <span className="flex min-w-0 items-center gap-1.5 truncate"><MapPin size={14} strokeWidth={1.5} className="shrink-0" />{d.country || 'Unknown'}</span>
                  <span className="flex items-center gap-1.5"><Flame size={14} strokeWidth={1.5} />{d.streak}d streak</span>
                </div>
                <p className="mt-3 truncate font-mono text-xs text-fg2">{d.languages?.slice(0, 3).join(' · ')}</p>
              </Link>))}
          </div>
          <div className="mt-5 flex items-center justify-center gap-3"><Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="num font-mono text-xs text-muted">{page} / {data.pages}</span><Button size="sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button></div>
        </>)}
    </div>
  );
}
