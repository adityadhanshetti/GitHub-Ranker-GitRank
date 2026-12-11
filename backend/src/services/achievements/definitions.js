export const ACHIEVEMENTS = [
  { key: 'first-commit', name: 'First Commit', description: 'Land your first scored commit', icon: 'GitCommitHorizontal', category: 'activity', criteria: { metric: 'totalCommits', threshold: 1 }, points: 20, order: 1 },
  { key: 'night-owl', name: 'Night Owl', description: 'Contribute after midnight, five times', icon: 'Moon', category: 'activity', criteria: { metric: 'nightActivities', threshold: 5 }, points: 40, order: 2 },
  { key: 'consistency-king', name: 'Consistency King', description: 'Keep a 7-day contribution streak', icon: 'Flame', category: 'streak', criteria: { metric: 'longestStreak', threshold: 7 }, points: 60, order: 3 },
  { key: 'month-of-code', name: 'Month of Code', description: 'Keep a 30-day contribution streak', icon: 'CalendarCheck', category: 'streak', criteria: { metric: 'longestStreak', threshold: 30 }, points: 150, order: 4 },
  { key: 'open-source-hero', name: 'Open Source Hero', description: 'Get 10 pull requests merged', icon: 'GitMerge', category: 'open-source', criteria: { metric: 'mergedPullRequests', threshold: 10 }, points: 100, order: 5 },
  { key: 'outside-contributor', name: 'Outside Contributor', description: 'Get 3 PRs merged into repositories you do not own', icon: 'Globe', category: 'open-source', criteria: { metric: 'externalMergedPullRequests', threshold: 3 }, points: 80, order: 6 },
  { key: 'reviewer', name: 'Reviewer', description: 'Complete 50 pull request reviews', icon: 'MessagesSquare', category: 'review', criteria: { metric: 'totalReviews', threshold: 50 }, points: 120, order: 7 },
  { key: 'repository-master', name: 'Repository Master', description: 'Create 10 repositories', icon: 'FolderGit2', category: 'activity', criteria: { metric: 'totalRepositories', threshold: 10 }, points: 70, order: 8 },
  { key: 'star-collector', name: 'Star Collector', description: 'Collect 50 stars across your repositories', icon: 'Star', category: 'activity', criteria: { metric: 'totalStars', threshold: 50 }, points: 90, order: 9 },
  { key: 'rising-star', name: 'Rising Star', description: 'Enter the global top 100', icon: 'TrendingUp', category: 'ranking', criteria: { metric: 'rankTop', threshold: 100 }, points: 150, order: 10 },
];

// Level curve: level n starts at 50 * (n-1)^2 XP.
export const levelFor = (xp) => {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const floor = 50 * (level - 1) ** 2, next = 50 * level ** 2;
  return { level, xp, floor, next, progress: Math.min(1, (xp - floor) / (next - floor)) };
};
