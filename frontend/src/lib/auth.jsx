import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ClerkProvider, useAuth as useClerkAuth, useClerk } from '@clerk/react';
import { setHeaderProvider } from './api';

const CLERK_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
export const isDemoAuth = !CLERK_KEY;

const AuthCtx = createContext({ isLoaded: false, isSignedIn: false });
export const useAuth = () => useContext(AuthCtx);

// Real auth: Clerk session token goes to the API as a bearer token. GitHub tokens never reach the browser.
function ClerkBridge({ children }) {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const clerk = useClerk();
  useEffect(() => {
    setHeaderProvider(async () => {
      const t = await getToken();
      return t ? { Authorization: `Bearer ${t}` } : {};
    });
  }, [getToken]);
  const value = useMemo(() => ({ isLoaded, isSignedIn: !!isSignedIn, signOut: () => clerk.signOut({ redirectUrl: '/' }), demo: false }), [isLoaded, isSignedIn, clerk]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

// Development only: pick a seeded developer instead of GitHub sign-in.
function DemoProvider({ children }) {
  const [user, setUser] = useState(() => localStorage.getItem('gitrank-demo-user'));
  useEffect(() => { setHeaderProvider(async () => (user ? { 'x-demo-user': user } : {})); }, [user]);
  setHeaderProvider(async () => (user ? { 'x-demo-user': user } : {}));
  const value = useMemo(() => ({
    isLoaded: true, isSignedIn: !!user, demo: true, demoUser: user,
    signInAs: (u) => { localStorage.setItem('gitrank-demo-user', u); setUser(u); },
    signOut: () => { localStorage.removeItem('gitrank-demo-user'); setUser(null); window.location.href = '/'; },
  }), [user]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function AuthProvider({ children }) {
  if (isDemoAuth) return <DemoProvider>{children}</DemoProvider>;
  return (
    <ClerkProvider publishableKey={CLERK_KEY} afterSignOutUrl="/" signInFallbackRedirectUrl="/dashboard" signUpFallbackRedirectUrl="/onboarding">
      <ClerkBridge>{children}</ClerkBridge>
    </ClerkProvider>
  );
}
