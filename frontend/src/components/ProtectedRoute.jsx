import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useMe } from '../lib/queries';
import { ErrorState, Skeleton } from './ui';

// Gates private pages. New accounts are sent to onboarding before they see anything else.
export default function ProtectedRoute({ requireOnboarded = true }) {
  const { isLoaded, isSignedIn } = useAuth();
  const loc = useLocation();
  const { data, isLoading, error, refetch } = useMe();
  if (!isLoaded || (isSignedIn && isLoading)) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-40 w-full" /></div>;
  if (!isSignedIn) return <Navigate to="/sign-in" state={{ from: loc.pathname }} replace />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (requireOnboarded && data && !data.user.onboarded) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}
