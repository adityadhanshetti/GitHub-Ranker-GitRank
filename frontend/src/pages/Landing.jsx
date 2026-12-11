import { Link } from 'react-router-dom';
import { ArrowRight, Eye, GitMerge, LineChart, ShieldCheck, Trophy } from 'lucide-react';
import { Logo } from '../components/Logo';
import { Avatar, Button, RankMove } from '../components/ui';
import { BadgeIcon } from '../components/bits';
import { Heatmap } from '../components/Heatmap';
import { useAuth } from '../lib/auth.jsx';
import { useLeaderboard, usePlatformStats, useAchievementCatalog } from '../lib/queries';
import { useTheme } from '../lib/theme.jsx';
import { fmt } from '../lib/utils';
import { Moon, Sun } from 'lucide-react';

// A fixed-looking calendar so the hero previews the heatmap without an API call.
const previewCal = Array.from({ length: 365 }, (_, i) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - (364 - i)); const n = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; return { date: d.toISOString().slice(0, 10), count: n < 0.3 ? 0 : Math.floor(n * 14) }; });

function Nav() {
  const { isSignedIn } = useAuth(); const { theme, toggle } = useTheme();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav className="hidden gap-1 sm:flex">{[['Leaderboard', '/leaderboard'], ['Feed', '/feed'], ['Discover', '/discover']].map(([l, to]) => <Link key={l} to={to} className="rounded-lg px-3 py-1.5 text-sm text-fg2 transition-colors hover:text-fg">{l}</Link>)}</nav>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={toggle} aria-label="Toggle theme" className="flex size-9 items-center justify-center rounded-lg text-fg2 transition-colors hover:bg-raised">{theme === 'dark' ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}</button>
          {isSignedIn ? <Button to="/dashboard" variant="light" size="sm">Open dashboard</Button> : (<><Link to="/sign-in" className="px-2 text-sm text-fg2 hover:text-fg">Log in</Link><Button to="/sign-up" variant="light" size="sm">Connect GitHub</Button></>)}
        </div>
      </div>
    </header>
  );
}

function PreviewBoard() {
  const { data } = useLeaderboard('global', { limit: 6, page: 1 });
  const rows = data?.entries || [];
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-2xl shadow-black/20">
      <div className="flex items-center justify-between border-b border-line px-5 py-3"><span className="text-sm text-fg">Global leaderboard</span><span className="font-mono text-xs text-muted">live</span></div>
      <ul>
        {(rows.length ? rows : Array.from({ length: 6 })).map((e, i) => (
          <li key={i} className="flex h-14 items-center gap-3 border-b border-line px-5 last:border-0">
            <span className="num w-6 font-mono text-sm text-muted">{i + 1}</span>
            {e ? <><Avatar src={e.avatar} name={e.name} size={32} /><span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-sm text-fg">{e.name}</span><span className="block truncate font-mono text-xs text-muted">@{e.username}</span></span><RankMove value={e.movement} /><span className="num w-16 text-right font-mono text-sm text-fg">{fmt(e.score)}</span></>
              : <span className="h-4 flex-1 animate-pulse rounded bg-raised" />}
          </li>))}
      </ul>
    </div>
  );
}

export default function Landing() {
  const stats = usePlatformStats().data; const ach = useAchievementCatalog().data;
  const numbers = [['Developers ranked', stats?.developers], ['Verified events scored', stats?.events], ['Pull requests merged', stats?.mergedPullRequests], ['Countries', stats?.countries?.length]];
  return (
    <div className="min-h-screen">
      <Nav />
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-24">
        <div>
          <h1 className="text-5xl font-medium leading-[1.05] tracking-tight sm:text-6xl">Your Code.<br />Your Contributions.<br /><span className="text-accent">Your Rank.</span></h1>
          <p className="mt-6 max-w-lg text-lg text-fg2">GitRank scores the commits, pull requests, reviews and issues on your GitHub account, then ranks you against developers worldwide. Every point traces back to a verified event.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Button to="/sign-up" variant="primary" size="lg"><GitHubMark />Connect GitHub</Button><Button to="/leaderboard" size="lg">Explore leaderboard<ArrowRight size={16} strokeWidth={1.5} /></Button></div>
          <p className="mt-4 text-[13px] text-muted">Read-only access. Spam commits, bots and duplicates score nothing.</p>
        </div>
        <PreviewBoard />
      </section>

      <section className="border-y border-line bg-sidebar"><div className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-line sm:px-6 lg:grid-cols-4">
        {numbers.map(([l, v]) => <div key={l} className="bg-sidebar px-4 py-8 sm:px-6"><p className="num text-4xl font-medium tracking-tight">{v == null ? '–' : fmt(v)}</p><p className="mt-1 text-[13px] text-muted">{l}</p></div>)}
      </div></section>

      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <h2 className="text-3xl font-medium tracking-tight">How it works</h2>
        <ol className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {[['Connect GitHub', 'Sign in with GitHub. We request read access only, and tokens stay on the server.'], ['Track your contributions', 'We sync your repositories, pull requests, reviews and issues, and keep them in sync.'], ['Earn developer points', 'Each verified event has a published point value, with daily limits against spam.'], ['Compete globally', 'Climb weekly, monthly and all-time boards, and unlock badges on the way.']].map(([t, d], i) => (
            <li key={t} className="bg-card p-6"><span className="font-mono text-xs text-muted">0{i + 1}</span><p className="mt-6 text-base font-medium">{t}</p><p className="mt-2 text-[13px] leading-relaxed text-fg2">{d}</p></li>))}
        </ol>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-24 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 className="text-3xl font-medium tracking-tight">Scoring you can audit</h2>
          <p className="mt-4 text-fg2">Reviews and merged work outweigh raw commit counts. Your dashboard shows exactly how many points each kind of activity gave you, and how many were held back by daily limits.</p>
          <ul className="mt-8 space-y-5">
            {[[ShieldCheck, 'Verified only', 'Points come from GitHub API data, never self-reported.'], [GitMerge, 'Merged work counts most', 'A merged pull request is worth five commits. Merging into someone else’s project earns a bonus.'], [Eye, 'Reviews are rewarded', 'Reviewing other people’s pull requests earns points and its own leaderboard.'], [LineChart, 'See the breakdown', 'Every score has a per-activity breakdown on your overview.']].map(([I, t, d]) => (
              <li key={t} className="flex gap-4"><I size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted" /><div><p className="text-sm font-medium">{t}</p><p className="text-[13px] text-fg2">{d}</p></div></li>))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5"><p className="mb-4 text-sm">Contribution heatmap</p><Heatmap calendar={previewCal} /></div>
      </section>

      <section className="border-t border-line bg-sidebar"><div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="text-3xl font-medium tracking-tight">{ach?.items ? `${ach.items.length} badges across ${ach.categories.length} categories` : 'Badges and levels'}</h2><Link to="/sign-up" className="text-sm text-fg2 hover:text-fg">Start earning<ArrowRight size={14} strokeWidth={1.5} className="ml-1.5 inline" /></Link></div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(ach?.categories || []).slice(0, 8).map((c) => ach.items.find((i) => i.category === c.key)).filter(Boolean).map((a) => (
            <div key={a.key} className="rounded-xl border border-line bg-card p-5"><span className="flex size-10 items-center justify-center rounded-lg bg-accent-soft text-accent"><BadgeIcon name={a.icon} /></span><p className="mt-4 text-sm font-medium">{a.name}</p><p className="mt-1 text-[13px] text-fg2">{a.description}</p></div>))}
        </div>
      </div></section>

      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-line bg-card p-8 sm:flex-row sm:items-center sm:p-12">
          <div><h2 className="text-3xl font-medium tracking-tight">See where you rank</h2><p className="mt-2 text-fg2">Connect GitHub and get your first score in a minute.</p></div>
          <div className="flex gap-3"><Button to="/sign-up" variant="primary" size="lg">Connect GitHub</Button><Button to="/leaderboard" size="lg"><Trophy size={16} strokeWidth={1.5} />Leaderboard</Button></div>
        </div>
      </section>

      <footer className="border-t border-line"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-[13px] text-muted sm:px-6">
        <Logo /><div className="flex gap-6"><Link to="/leaderboard" className="hover:text-fg">Leaderboard</Link><Link to="/discover" className="hover:text-fg">Discover</Link><Link to="/feed" className="hover:text-fg">Feed</Link></div>
        <p>GitRank is not affiliated with GitHub.</p></div></footer>
    </div>
  );
}

function GitHubMark() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" /></svg>;
}
