import { Link } from 'react-router-dom';

export const Mark = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--raised)" /><path d="M9 22V10m7 12V14m7 8V18" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" /></svg>
);
export const Logo = ({ to = '/' }) => (
  <Link to={to} className="inline-flex items-center gap-2.5 text-[15px] font-medium tracking-tight text-fg"><Mark />GitRank</Link>
);
