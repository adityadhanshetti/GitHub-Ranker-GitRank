import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { SignIn, SignUp } from '@clerk/react';
import { useQuery } from '@tanstack/react-query';

import { Logo } from '../components/Logo';
import { Avatar, Skeleton } from '../components/ui';
import { isDemoAuth, useAuth } from '../lib/auth.jsx';
import { get } from '../lib/api';

function Shell({ children, title, text }) {
  return (
    <div className="flex min-h-screen flex-col items-center px-4 py-10">
      <Logo />
      <div className="my-auto w-full max-w-md py-10">
        <h1 className="text-center text-2xl font-medium tracking-tight">{title}</h1>
        <p className="mb-6 mt-1 text-center text-sm text-fg2">{text}</p>
        {children}
      </div>
    </div>
  );
}

function DemoPicker() {
  const { signInAs } = useAuth(); const nav = useNavigate(); const loc = useLocation();
  const { data, isLoading } = useQuery({ queryKey: ['demo-users'], queryFn: () => get('/leaderboard/global', { limit: 12 }) });
  return (
    <div className="rounded-xl border border-line bg-card p-5">
      <p className="mb-4 rounded-lg bg-raised px-3 py-2 text-[13px] text-fg2">Demo mode: Clerk is not configured, so you can sign in as a seeded developer. Add a Clerk key to enable GitHub sign-in.</p>
      <ul className="space-y-1">
        {isLoading ? <Skeleton className="h-40" /> : data?.entries?.map((e) => (
          <li key={e.username}><button onClick={() => { signInAs(e.username); nav(loc.state?.from || '/dashboard'); }} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-raised"><Avatar src={e.avatar} name={e.name} size={28} /><span className="flex-1 text-sm text-fg">{e.name}</span><span className="font-mono text-xs text-muted">@{e.username}</span></button></li>))}
      </ul>
    </div>
  );
}

export function SignInPage() {
  const { isSignedIn } = useAuth();
  if (isSignedIn) return <Navigate to="/dashboard" replace />;
  return (
    <Shell title="Sign in to GitRank" text="Continue with your GitHub account">
      {isDemoAuth ? <DemoPicker /> : <div className="flex justify-center"><SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" /></div>}
    </Shell>
  );
}
export function SignUpPage() {
  const { isSignedIn } = useAuth();
  if (isSignedIn) return <Navigate to="/onboarding" replace />;
  return (
    <Shell title="Create your account" text="Sign up with GitHub. We only ask for read access.">
      {isDemoAuth ? <DemoPicker /> : <div className="flex justify-center"><SignUp routing="path" path="/sign-up" signInUrl="/sign-in" /></div>}
    </Shell>
  );
}
