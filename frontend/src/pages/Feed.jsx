import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Chip, EmptyState, ErrorState, PageHeader, Skeleton, Avatar, Button } from '../components/ui';
import { EVENT_ICON } from '../components/bits';
import { useFeed } from '../lib/queries';
import { timeAgo } from '../lib/utils';

const FILTERS = [['', 'All'], ['merged', 'Merged PRs'], ['repos', 'New repositories'], ['stars', 'Stars'], ['reviews', 'Reviews'], ['issues', 'Closed issues'], ['achievements', 'Achievements']];
const verb = (i) => ({
  pr_merged: 'merged a pull request', external_contribution: 'contributed to an external repository', repo_created: 'created a repository', star_received: `received ${i.count || ''} stars`.replace('  ', ' '),
  pr_review: 'reviewed a pull request', issue_closed: 'closed an issue', achievement: i.description.toLowerCase(),
}[i.type] || i.description);

export default function Feed() {
  const [type, setType] = useState(''); const [limit, setLimit] = useState(20);
  const { data, isLoading, isFetching, error, refetch } = useFeed({ page: 1, limit, ...(type && { type }) });
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Activity feed" text="Verified activity from developers on GitRank" />
      <div className="mb-4 flex flex-wrap gap-2">{FILTERS.map(([v, l]) => <Chip key={v} active={type === v} onClick={() => { setType(v); setLimit(20); }}>{l}</Chip>)}</div>
      {isLoading ? <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        : error ? <ErrorState error={error} onRetry={refetch} />
        : !data.items.length ? <Card><EmptyState title="Nothing here yet" text="No activity matches this filter." /></Card>
        : (<>
          <Card className="divide-y divide-line">
            {data.items.map((i) => { const I = EVENT_ICON[i.type] || EVENT_ICON.achievement; return (
              <div key={`${i.type}-${i.id}`} className="flex items-start gap-3 p-4">
                <Link to={`/developer/${i.user.username}`}><Avatar src={i.user.avatar} name={i.user.name} size={36} /></Link>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-fg2"><Link to={`/developer/${i.user.username}`} className="font-medium text-fg hover:underline">{i.user.name}</Link> {verb(i)}</p>
                  {i.repository && <p className="mt-0.5 truncate font-mono text-xs text-muted">{i.url ? <a href={i.url} target="_blank" rel="noreferrer" className="hover:text-fg2 hover:underline">{i.repository}</a> : i.repository}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs text-muted"><I size={16} strokeWidth={1.5} /><span className="w-14 text-right">{timeAgo(i.date)}</span></div>
              </div>); })}
          </Card>
          {data.hasMore && <div className="mt-4 text-center"><Button loading={isFetching} onClick={() => setLimit(limit + 20)}>Load more</Button></div>}
        </>)}
    </div>
  );
}
