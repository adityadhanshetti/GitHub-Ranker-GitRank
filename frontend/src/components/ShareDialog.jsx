import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Link2, Share2, X } from 'lucide-react';
import { Button } from './ui';
import { API_URL, errorMessage } from '../lib/api';

const XIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1.2 2h7l4.8 6.3L18.9 2Zm-1.2 18h1.9L6.5 3.9H4.5L17.7 20Z" /></svg>;

function CopyButton({ text, label, icon: Icon = Copy }) {
  const [done, setDone] = useState(false);
  return <Button size="sm" onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); }}>{done ? <Check size={14} strokeWidth={1.5} /> : <Icon size={14} strokeWidth={1.5} />}{done ? 'Copied' : label}</Button>;
}

// The card is an SVG from the API. For sharing we rasterise it in the browser, so it works as a normal image on any site.
async function svgToPng(url, w = 1200, h = 630) {
  const svg = await (await fetch(url)).text();
  const blobUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.src = blobUrl; await img.decode();
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
    const ctx = c.getContext('2d'); ctx.scale(2, 2); ctx.drawImage(img, 0, 0, w, h);
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not render image'))), 'image/png'));
  } finally { URL.revokeObjectURL(blobUrl); }
}

export default function ShareDialog({ username, open, onClose }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { if (!open) return undefined; const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open, onClose]);
  if (!open) return null;
  const card = `${API_URL}/cards/${username}/share.svg`; const badge = `${API_URL}/cards/${username}/badge.svg`;
  const profile = `${window.location.origin}/developer/${username}`;
  const text = `My developer rank on GitRank`;
  const md = `[![GitRank](${badge})](${profile})`;
  const png = async () => { setBusy(true); setErr(''); try { return await svgToPng(card); } catch (e) { setErr(errorMessage(e)); return null; } finally { setBusy(false); } };
  const download = async () => { const b = await png(); if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `gitrank-${username}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const nativeShare = async () => {
    const b = await png(); if (!b) return;
    const file = new File([b], `gitrank-${username}.png`, { type: 'image/png' });
    try { await navigator.share(navigator.canShare?.({ files: [file] }) ? { files: [file], text, url: profile } : { text, url: profile }); } catch { /* cancelled */ }
  };
  // Portal to <body>: pages animate with a transform, which would otherwise pin a fixed overlay to the page instead of the screen.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Share your card">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="fade-up relative max-h-full w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-card p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-base font-medium">Share your card</h2><button onClick={onClose} aria-label="Close" className="text-muted hover:text-fg"><X size={18} strokeWidth={1.5} /></button></div>
        <img src={card} alt="Your GitRank card" className="w-full rounded-xl border border-line" />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" size="sm" loading={busy} onClick={download}><Download size={14} strokeWidth={1.5} />Download PNG</Button>
          {typeof navigator !== 'undefined' && navigator.share && <Button size="sm" onClick={nativeShare}><Share2 size={14} strokeWidth={1.5} />Share</Button>}
          <a className="inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-raised px-3 text-[13px] font-medium text-fg transition-colors hover:bg-line" target="_blank" rel="noreferrer noopener" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(profile)}`}><XIcon />Post</a>
          <a className="inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-raised px-3 text-[13px] font-medium text-fg transition-colors hover:bg-line" target="_blank" rel="noreferrer noopener" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(profile)}`}>LinkedIn</a>
          <CopyButton text={profile} label="Copy profile link" icon={Link2} />
        </div>
        {err && <p className="mt-2 text-[13px] text-neg">{err}</p>}
        <p className="mt-2 text-xs text-muted">Social sites cannot preview this page on their own, so download the image and attach it to your post.</p>

        <div className="mt-6 border-t border-line pt-5">
          <p className="text-sm font-medium">README badge</p>
          <p className="mt-1 text-[13px] text-muted">Paste this in your GitHub profile README. It updates as your rank changes.</p>
          <img src={badge} alt="GitRank badge" className="mt-3 h-[22px]" />
          <pre className="scroll-thin mt-3 overflow-x-auto rounded-lg border border-line bg-raised p-3 font-mono text-xs text-fg2">{md}</pre>
          <div className="mt-2"><CopyButton text={md} label="Copy Markdown" /></div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
