import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import { SignInPage, SignUpPage } from './pages/Auth';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Leaderboard from './pages/Leaderboard';
import Discover from './pages/Discover';
import Feed from './pages/Feed';
import Achievements from './pages/Achievements';
import Compare from './pages/Compare';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import { Button, Card, EmptyState } from './components/ui';

const NotFound = () => <Card><EmptyState title="Page not found" text="That page does not exist." action={<Button to="/">Go home</Button>} /></Card>;

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/sign-in/*" element={<SignInPage />} />
      <Route path="/sign-up/*" element={<SignUpPage />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route element={<AppLayout />}>
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/feed" element={<Feed />} />
        <Route path="/compare" element={<Compare />} />
        <Route path="/developer/:username" element={<Profile />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/achievements" element={<Achievements />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/me" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
