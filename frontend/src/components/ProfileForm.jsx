import { useState } from 'react';
import { X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Button, Field, Input, Select, Textarea } from './ui';
import { get } from '../lib/api';

const LANGS = ['TypeScript', 'JavaScript', 'Python', 'Rust', 'Go', 'Java', 'Kotlin', 'C++', 'C#', 'Ruby', 'PHP', 'Swift'];
const INTERESTS = ['Open source', 'Web', 'Systems', 'Data', 'Mobile', 'DevOps', 'Security', 'AI tooling', 'Games'];

function TagInput({ value, onChange, suggestions, placeholder }) {
  const [text, setText] = useState('');
  const add = (t) => { const v = t.trim(); if (v && !value.some((x) => x.toLowerCase() === v.toLowerCase()) && value.length < 20) onChange([...value, v]); setText(''); };
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {value.map((t) => <span key={t} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-raised pl-3 pr-2 text-[13px] text-fg">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="text-muted hover:text-fg"><X size={12} strokeWidth={1.5} /></button></span>)}
      </div>
      <Input value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(text); } }} />
      <div className="mt-2 flex flex-wrap gap-1.5">{suggestions.filter((s) => !value.includes(s)).slice(0, 8).map((s) => <button key={s} type="button" onClick={() => add(s)} className="h-6 rounded-full border border-dashed border-line px-2.5 text-xs text-muted transition-colors hover:text-fg">+ {s}</button>)}</div>
    </div>
  );
}

// Shared by onboarding and settings.
export function ProfileForm({ user, onSubmit, saving, submitLabel = 'Save changes', error }) {
  const [f, setF] = useState({ name: user.name || '', bio: user.bio || '', location: user.location || '', country: user.country || '', portfolio: user.portfolio || '', languages: user.languages || [], interests: user.interests || [] });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const countries = useQuery({ queryKey: ['countries'], queryFn: () => get('/meta/countries'), staleTime: Infinity }).data?.items || [];
  const countryOptions = f.country && !countries.includes(f.country) ? [f.country, ...countries] : countries;
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit({ ...f, name: f.name.trim() }); }} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Display name"><Input required maxLength={80} value={f.name} onChange={set('name')} /></Field>
        <Field label="GitHub username" hint="Linked from your GitHub account"><Input value={`@${user.username}`} readOnly disabled className="font-mono" /></Field>
      </div>
      <Field label="Bio" hint={`${f.bio.length} / 280`}><Textarea maxLength={280} value={f.bio} onChange={set('bio')} placeholder="What do you build?" /></Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Location (optional)"><Input value={f.location} onChange={set('location')} placeholder="City" maxLength={80} /></Field>
        <Field label="Country (optional)" hint="Used for country leaderboards"><Select className="w-full" value={f.country} onChange={set('country')}><option value="">Not set</option>{countryOptions.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Field>
      </div>
      <Field label="Portfolio URL (optional)"><Input type="url" value={f.portfolio} onChange={set('portfolio')} placeholder="https://" /></Field>
      <Field label="Preferred languages"><TagInput value={f.languages} onChange={(v) => setF({ ...f, languages: v })} suggestions={LANGS} placeholder="Add a language and press Enter" /></Field>
      <Field label="Developer interests"><TagInput value={f.interests} onChange={(v) => setF({ ...f, interests: v })} suggestions={INTERESTS} placeholder="Add an interest and press Enter" /></Field>
      {error && <p className="text-[13px] text-neg">{error}</p>}
      <Button type="submit" variant="primary" size="lg" loading={saving}>{submitLabel}</Button>
    </form>
  );
}
