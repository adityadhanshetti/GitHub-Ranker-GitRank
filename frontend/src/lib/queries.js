import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { api, get } from './api';
import { useAuth } from './auth.jsx';

const useAuthedQuery = (key, url, params, opts = {}) => {
  const { isSignedIn, isLoaded } = useAuth();
  return useQuery({ queryKey: [key, params, isSignedIn], queryFn: () => get(url, params), enabled: isLoaded && isSignedIn, ...opts });
};

export const useMe = (opts) => useAuthedQuery('me', '/auth/me', undefined, opts);
export const useOverview = () => useAuthedQuery('overview', '/dashboard/overview');
export const useAnalytics = () => useAuthedQuery('analytics', '/dashboard/analytics');
export const useMyActivity = (params) => useAuthedQuery('my-activity', '/dashboard/activity', params, { placeholderData: keepPreviousData });
export const useMyAchievements = () => useAuthedQuery('my-achievements', '/achievements/user');
export const useNotifications = () => useAuthedQuery('notifications', '/notifications', undefined, { refetchInterval: 60_000 });

export function useLeaderboard(category, params) {
  const { isSignedIn, isLoaded } = useAuth();
  return useQuery({ queryKey: ['leaderboard', category, params, isSignedIn], queryFn: () => get(`/leaderboard/${category}`, params), enabled: isLoaded, placeholderData: keepPreviousData });
}
export const useDevelopers = (params) => useQuery({ queryKey: ['developers', params], queryFn: () => get('/developers', params), placeholderData: keepPreviousData });
export const useDeveloper = (u) => useQuery({ queryKey: ['developer', u], queryFn: () => get(`/developers/${u}`), enabled: !!u });
export const useDeveloperActivities = (u, params) => useQuery({ queryKey: ['developer-activities', u, params], queryFn: () => get(`/developers/${u}/activities`, params), enabled: !!u });
export const useAchievementCatalog = () => useQuery({ queryKey: ['achievements'], queryFn: () => get('/achievements') });
export const useCompare = (a, b) => useQuery({ queryKey: ['compare', a, b], queryFn: () => get('/compare', { users: `${a},${b}` }), enabled: !!a && !!b && a !== b, retry: false });
export const useFeed = (params) => useQuery({ queryKey: ['feed', params], queryFn: () => get('/feed', params), placeholderData: keepPreviousData });
export const usePlatformStats = () => useQuery({ queryKey: ['platform'], queryFn: () => get('/meta/stats'), staleTime: 120_000 });
export const useScoringRules = () => useQuery({ queryKey: ['rules'], queryFn: () => get('/meta/scoring'), staleTime: 600_000 });
export const useSearch = (q) => useQuery({ queryKey: ['search', q], queryFn: () => get('/search', { q }), enabled: q.length > 0, staleTime: 60_000 });

export function useSync() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/github/sync').then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
  });
}
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (body) => api.patch('/settings/profile', body).then((r) => r.data), onSuccess: () => qc.invalidateQueries() });
}
export function useUpdatePreferences() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (body) => api.patch('/settings/preferences', body).then((r) => r.data), onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }) });
}
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => api.post('/notifications/read'), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
}

export const useCheckIn = () => useAuthedQuery('checkin', '/checkin');
export const useThemes = () => useAuthedQuery('themes', '/settings/themes');
export function useSeasons() {
  const { isSignedIn, isLoaded } = useAuth();
  return useQuery({ queryKey: ['seasons', isSignedIn], queryFn: () => get('/seasons'), enabled: isLoaded, staleTime: 60_000 });
}
export function useCheckInAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (restore) => api.post('/checkin', { restore: Boolean(restore) }).then((r) => r.data),
    onSuccess: (data) => {
      qc.setQueriesData({ queryKey: ['checkin'] }, data);
      ['overview', 'my-achievements', 'notifications', 'me'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
  });
}
