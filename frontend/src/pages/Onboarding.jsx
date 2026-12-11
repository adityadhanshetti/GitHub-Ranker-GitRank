import { useNavigate } from 'react-router-dom';
import { Navigate } from 'react-router-dom';
import { Avatar, Card, Skeleton } from '../components/ui';
import { Logo } from '../components/Logo';
import { ProfileForm } from '../components/ProfileForm';
import { errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth.jsx';
import { useMe, useSync, useUpdateProfile } from '../lib/queries';

export default function Onboarding() {
  const { isLoaded, isSignedIn } = useAuth(); const nav = useNavigate();
  const { data, isLoading } = useMe(); const update = useUpdateProfile(); const sync = useSync();
  if (isLoaded && !isSignedIn) return <Navigate to="/sign-in" replace />;
  if (isLoading || !data) return <div className="mx-auto max-w-xl p-6"><Skeleton className="h-96" /></div>;
  if (data.user.onboarded) return <Navigate to="/dashboard" replace />;
  const submit = (body) => update.mutate({ ...body, onboarded: true }, { onSuccess: () => { sync.mutate(); nav('/dashboard'); } });
  return (
    <div className="mx-auto min-h-screen max-w-xl px-4 py-10">
      <Logo />
      <h1 className="mt-10 text-2xl font-medium tracking-tight">Set up your profile</h1>
      <p className="mt-1 text-sm text-fg2">This is what other developers see. You can change it later in settings.</p>
      <Card className="mt-6 p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3 border-b border-line pb-5"><Avatar src={data.user.avatar} name={data.user.name} size={48} /><div><p className="text-sm text-fg">{data.user.name}</p><p className="font-mono text-xs text-muted">@{data.user.username} · from GitHub</p></div></div>
        <ProfileForm user={data.user} saving={update.isPending} onSubmit={submit} submitLabel="Finish and sync GitHub" error={update.isError ? errorMessage(update.error) : null} />
      </Card>
    </div>
  );
}
