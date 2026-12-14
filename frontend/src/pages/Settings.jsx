import { RefreshCw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { ProfileForm } from '../components/ProfileForm';
import { Button, Card, CardHeader, ErrorState, PageHeader, Skeleton } from '../components/ui';
import { Lock } from 'lucide-react';
import { useMe, useScoringRules, useThemes, useSync, useUpdatePreferences, useUpdateProfile } from '../lib/queries';
import { EVENT_LABEL } from '../components/bits';
import { errorMessage } from '../lib/api';
import { useTheme } from '../lib/theme.jsx';
import { cn, timeAgo } from '../lib/utils';
import { useState } from 'react';
import { coverStyle } from '../lib/themes';

const Toggle = ({ checked, onChange, label, hint }) => (
  <div className="flex items-center justify-between gap-6 py-3">
    <div><p className="text-sm text-fg">{label}</p><p className="text-[13px] text-muted">{hint}</p></div>
    <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-raised ring-1 ring-line')}>
      <span className={cn('absolute top-0.5 size-4 rounded-full bg-white transition-transform', checked ? 'translate-x-[18px]' : 'translate-x-0.5')} />
    </button>
  </div>
);

export default function Settings() {
  const { data, isLoading, error, refetch } = useMe({ refetchInterval: (q) => (q.state.data?.sync?.status === 'syncing' ? 3000 : false) });
  const update = useUpdateProfile(); const prefs = useUpdatePreferences(); const sync = useSync(); const rules = useScoringRules().data;
  const themes = useThemes().data; const { theme, toggle } = useTheme(); const [saved, setSaved] = useState(false);
  useQueryClient();
  if (isLoading) return <Skeleton className="h-96" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const { user, sync: st } = data; const syncing = st.status === 'syncing' || sync.isPending;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="Settings" />
      <Card><CardHeader title="Public profile" hint="Shown on your developer page" />
        <div className="p-5"><ProfileForm user={user} saving={update.isPending} error={update.isError ? errorMessage(update.error) : (saved ? null : null)} onSubmit={(b) => update.mutate(b, { onSuccess: () => { setSaved(true); setTimeout(() => setSaved(false), 2500); } })} submitLabel={saved ? 'Saved' : 'Save changes'} /></div></Card>
      {themes && <Card><CardHeader title="Profile theme" hint={`You are level ${themes.level}. Higher levels unlock more themes.`} />
        <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
          {themes.items.map((t) => { const on = themes.selected === t.key; return (
            <button key={t.key} disabled={!t.unlocked || update.isPending} onClick={() => update.mutate({ profileTheme: t.key })} aria-pressed={on}
              className={cn('overflow-hidden rounded-lg border text-left transition-colors', on ? 'border-accent' : 'border-line hover:border-fg2', !t.unlocked && 'cursor-not-allowed opacity-60 hover:border-line')}>
              <div className="relative h-14 border-b border-line" style={coverStyle(t.pattern, theme, t.accent[theme])}>
                <div className="absolute bottom-2 left-3 flex gap-1">{t.ramp[theme].map((c) => <i key={c} className="size-3 rounded-[3px]" style={{ background: c }} />)}</div>
              </div>
              <div className="flex items-center justify-between px-3 py-2"><span className="text-[13px] text-fg">{t.name}</span><span className="num flex items-center gap-1 font-mono text-xs text-muted">{t.unlocked ? (on ? 'Active' : '') : <><Lock size={12} strokeWidth={1.5} />Lv {t.level}</>}</span></div>
            </button>); })}
        </div>
        {update.isError && <p className="px-5 pb-4 text-[13px] text-neg">{errorMessage(update.error)}</p>}
      </Card>}
      <Card><CardHeader title="Preferences" />
        <div className="divide-y divide-line px-5 pb-2">
          <Toggle label="Public profile" hint="Appear on leaderboards, discovery and the feed" checked={user.isPublic} onChange={(v) => prefs.mutate({ isPublic: v })} />
          <Toggle label="Achievement notifications" hint="Show a notification when you unlock a badge" checked={user.preferences.notifications} onChange={(v) => prefs.mutate({ notifications: v })} />
          <Toggle label="Light theme" hint="Dark is the default" checked={theme === 'light'} onChange={() => { toggle(); prefs.mutate({ theme: theme === 'dark' ? 'light' : 'dark' }); }} />
        </div></Card>
      <Card><CardHeader title="GitHub connection" hint={`Connected as @${user.username}`} />
        <div className="space-y-3 p-5">
          <p className="text-[13px] text-fg2">{st.lastSyncedAt ? `Last synced ${timeAgo(st.lastSyncedAt)}.` : 'Never synced.'} GitRank also syncs automatically every few hours and when GitHub sends a webhook.</p>
          {st.error && <p className="text-[13px] text-neg">{st.error}</p>}
          {st.limited && <p className="text-[13px] text-muted">Private contributions are limited. Only public activity is scored.</p>}
          <Button onClick={() => sync.mutate()} loading={syncing} disabled={syncing}><RefreshCw size={16} strokeWidth={1.5} className={syncing ? 'hidden' : ''} />{syncing ? 'Syncing' : 'Sync now'}</Button>
          {sync.isError && <p className="text-[13px] text-neg">{errorMessage(sync.error)}</p>}
        </div></Card>
      {rules && <Card><CardHeader title="How scoring works" hint="Points are set on the server and apply to everyone" />
        <div className="p-5"><dl className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">{Object.entries(rules.weights).map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-1.5 text-[13px]"><dt className="text-fg2">{EVENT_LABEL[k] || k}</dt><dd className="num font-mono text-fg">{v}</dd></div>)}</dl>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-[13px] text-muted">{rules.notes.map((n) => <li key={n}>{n}</li>)}<li>Daily limit: {rules.dailyPointsCap} points.</li></ul></div></Card>}
    </div>
  );
}
