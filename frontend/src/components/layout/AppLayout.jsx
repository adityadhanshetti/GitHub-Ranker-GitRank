import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Award, Bell, Compass, GitCompareArrows, LayoutDashboard, LogOut, Menu, Moon, Radio, Search, Settings, Sun, Trophy, User, X } from 'lucide-react';
import { Logo } from '../Logo';
import { Avatar, Button, Keycap, Skeleton } from '../ui';
import { useAuth } from '../../lib/auth.jsx';
import { useTheme } from '../../lib/theme.jsx';
import { useClickOutside, useDebounced } from '../../lib/hooks';
import { useMarkRead, useMe, useNotifications, useSearch, useThemes } from '../../lib/queries';
import { themeVars } from '../../lib/themes';
import { cn, timeAgo } from '../../lib/utils';

const ICON = { size: 16, strokeWidth: 1.5 };

function Sidebar({ me, onNavigate }) {
  const items = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, group: 'Compete' },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { to: '/discover', label: 'Discover Developers', icon: Compass },
    { to: '/feed', label: 'Activity Feed', icon: Radio },
    { to: '/achievements', label: 'Achievements', icon: Award, group: 'You' },
    { to: '/compare', label: 'Compare Developers', icon: GitCompareArrows },
    { to: me ? `/developer/${me.username}` : '/sign-in', label: 'My Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];
  return (
    <nav className="flex h-full flex-col px-3 py-4" aria-label="Main">
      <div className="mb-6 px-2"><Logo /></div>
      <div className="flex-1">
        {items.map((it) => (
          <div key={it.label}>
            {it.group && <p className="mb-2 mt-6 px-2 text-[13px] text-muted first:mt-0">{it.group}</p>}
            <NavLink to={it.to} onClick={onNavigate} end={it.to === '/dashboard'}
              className={({ isActive }) => cn('mb-0.5 flex h-9 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors', isActive ? 'bg-raised text-fg ring-1 ring-line' : 'text-fg2 hover:bg-raised/60 hover:text-fg')}>
              <it.icon {...ICON} className="shrink-0 text-muted" />{it.label}
            </NavLink>
          </div>
        ))}
      </div>
      {me && (
        <Link to={`/developer/${me.username}`} onClick={onNavigate} className="mt-4 flex items-center gap-3 rounded-lg border border-line p-2.5 transition-colors hover:bg-raised">
          <Avatar src={me.avatar} name={me.name} size={32} />
          <div className="min-w-0 leading-tight"><p className="truncate text-[13px] text-fg">{me.name}</p><p className="num font-mono text-xs text-muted">#{me.rank || '–'} · {me.score.toLocaleString('en-US')} pts</p></div>
        </Link>
      )}
    </nav>
  );
}

function GlobalSearch() {
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false);
  const dq = useDebounced(q.trim(), 200);
  const { data, isFetching } = useSearch(dq);
  const nav = useNavigate(); const input = useRef(null);
  const ref = useClickOutside(useCallback(() => setOpen(false), []));
  useEffect(() => {
    const k = (e) => { if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName)) { e.preventDefault(); input.current?.focus(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const go = (u) => { setOpen(false); setQ(''); nav(`/developer/${u}`); };
  return (
    <div ref={ref} className="relative w-full max-w-sm">
      <Search {...ICON} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder="Search Developers" aria-label="Search developers"
        onKeyDown={(e) => { if (e.key === 'Enter' && data?.items?.[0]) go(data.items[0].username); }}
        className="h-9 w-full rounded-lg border border-line bg-raised pl-9 pr-9 text-sm text-fg placeholder:text-muted focus:border-accent/60 focus:outline-none" />
      <span className="absolute right-2.5 top-1/2 hidden -translate-y-1/2 sm:block"><Keycap>/</Keycap></span>
      {open && dq && (
        <div className="fade-up absolute left-0 right-0 top-11 z-30 overflow-hidden rounded-xl border border-line bg-card p-1 shadow-lg shadow-black/20">
          {isFetching && !data ? <div className="p-3"><Skeleton className="h-5 w-full" /></div>
            : data?.items?.length ? data.items.map((u) => (
              <button key={u.username} onClick={() => go(u.username)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-raised">
                <Avatar src={u.avatar} name={u.name} size={24} /><span className="min-w-0 flex-1 truncate text-sm text-fg">{u.name}<span className="ml-2 font-mono text-xs text-muted">@{u.username}</span></span><span className="num font-mono text-xs text-muted">#{u.rank}</span>
              </button>))
              : <p className="p-3 text-[13px] text-muted">No developers match “{dq}”</p>}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(useCallback(() => setOpen(false), []));
  const { data } = useNotifications(); const read = useMarkRead();
  const unseen = data?.unseen || 0;
  return (
    <div ref={ref} className="relative">
      <Button variant="ghost" size="sm" className="relative size-9 px-0" aria-label="Notifications" onClick={() => { setOpen((o) => !o); if (!open && unseen) read.mutate(); }}>
        <Bell {...ICON} />{unseen > 0 && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-accent" />}
      </Button>
      {open && (
        <div className="fade-up absolute right-0 top-11 z-30 w-80 overflow-hidden rounded-xl border border-line bg-card shadow-lg shadow-black/20">
          <p className="border-b border-line px-4 py-3 text-sm font-medium">Notifications</p>
          <div className="max-h-80 overflow-y-auto scroll-thin">
            {data?.items?.length ? data.items.map((n) => (
              <div key={n.id} className="flex gap-3 border-b border-line px-4 py-3 last:border-0"><Award {...ICON} className="mt-0.5 shrink-0 text-accent" /><div><p className="text-sm text-fg">{n.title}</p><p className="text-xs text-muted">{n.description} · {timeAgo(n.date)}</p></div></div>
            )) : <p className="px-4 py-8 text-center text-[13px] text-muted">Nothing new. Badges you unlock show up here.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function UserMenu({ me }) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(useCallback(() => setOpen(false), []));
  const { signOut } = useAuth();
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-label="Account menu" className="rounded-full ring-offset-2 ring-offset-bg transition-shadow hover:ring-2 hover:ring-line"><Avatar src={me.avatar} name={me.name} size={32} /></button>
      {open && (
        <div className="fade-up absolute right-0 top-11 z-30 w-56 rounded-xl border border-line bg-card p-1 shadow-lg shadow-black/20">
          <div className="px-3 py-2"><p className="truncate text-sm text-fg">{me.name}</p><p className="font-mono text-xs text-muted">@{me.username}</p></div>
          <div className="my-1 h-px bg-line" />
          {[['My profile', `/developer/${me.username}`, User], ['Settings', '/settings', Settings]].map(([l, to, I]) => (
            <Link key={l} to={to} onClick={() => setOpen(false)} className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm text-fg2 transition-colors hover:bg-raised hover:text-fg"><I {...ICON} />{l}</Link>))}
          <button onClick={signOut} className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-sm text-fg2 transition-colors hover:bg-raised hover:text-fg"><LogOut {...ICON} />Sign out</button>
        </div>
      )}
    </div>
  );
}

// Applies the signed-in user's chosen theme to the whole app by overriding the accent variables on <html>.
function useAppAccent() {
  const t = useThemes().data; const { theme: mode } = useTheme();
  const sel = t?.items.find((i) => i.key === t.selected);
  useEffect(() => {
    const root = document.documentElement; const vars = themeVars(sel, mode); const keys = Object.keys(vars);
    keys.forEach((k) => root.style.setProperty(k, vars[k]));
    return () => keys.forEach((k) => root.style.removeProperty(k));
  }, [sel, mode]);
}

export default function AppLayout() {
  useAppAccent();
  const { isSignedIn, isLoaded } = useAuth();
  const { data } = useMe();
  const me = data?.user;
  const { theme, toggle } = useTheme();
  const [drawer, setDrawer] = useState(false);
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-line bg-sidebar lg:block"><Sidebar me={me} /></aside>
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-line bg-sidebar"><button className="absolute right-3 top-4 text-muted" onClick={() => setDrawer(false)} aria-label="Close menu"><X {...ICON} /></button><Sidebar me={me} onNavigate={() => setDrawer(false)} /></aside></div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="sm" className="size-9 px-0 lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}><Menu {...ICON} /></Button>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-1">
            {isSignedIn && <Notifications />}
            <Button variant="ghost" size="sm" className="size-9 px-0" aria-label="Toggle theme" onClick={toggle}>{theme === 'dark' ? <Sun {...ICON} /> : <Moon {...ICON} />}</Button>
            <div className="ml-2">{isSignedIn && me ? <UserMenu me={me} /> : isLoaded && !isSignedIn ? <Button to="/sign-in" variant="light" size="sm">Sign in</Button> : <Skeleton className="size-8 rounded-full" />}</div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8"><div key={loc.pathname} className="fade-up"><Outlet /></div></main>
      </div>
    </div>
  );
}
