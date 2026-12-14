// Categories shown as tabs in the UI. `blurb` is the one-line description under the tab.
export const CATEGORIES = [
  { key: 'activity', label: 'Builder', blurb: 'Ship code and start things' },
  { key: 'streak', label: 'Streaks', blurb: 'Show up day after day' },
  { key: 'open-source', label: 'Open source', blurb: 'Contribute to projects you do not own' },
  { key: 'review', label: 'Reviewing', blurb: 'Make other people\u2019s code better' },
  { key: 'community', label: 'Community', blurb: 'Stars, followers and recognition' },
  { key: 'craft', label: 'Craft', blurb: 'Range, tidiness and follow-through' },
  { key: 'rhythm', label: 'Rhythm', blurb: 'When and how you work' },
  { key: 'ranking', label: 'Ranking', blurb: 'Where you stand on the board' },
  { key: 'milestone', label: 'Milestones', blurb: 'Lifetime score landmarks' },
];

const a = (order, key, name, description, icon, category, metric, threshold, points) =>
  ({ key, name, description, icon, category, criteria: { metric, threshold }, points, order });

export const ACHIEVEMENTS = [
  // Builder
  a(1, 'first-commit', 'First Commit', 'Land your first scored commit', 'GitCommitHorizontal', 'activity', 'totalCommits', 1, 20),
  a(2, 'commit-century', 'Commit Century', 'Reach 100 scored commits', 'Hash', 'activity', 'totalCommits', 100, 50),
  a(3, 'thousand-cuts', 'Thousand Cuts', 'Reach 1,000 scored commits', 'Gem', 'activity', 'totalCommits', 1000, 150),
  a(4, 'repository-master', 'Repository Master', 'Create 10 repositories', 'FolderGit2', 'activity', 'totalRepositories', 10, 70),
  a(5, 'pull-pioneer', 'Pull Pioneer', 'Open your first pull request', 'GitPullRequest', 'activity', 'totalPullRequests', 1, 20),
  a(6, 'pr-regular', 'PR Regular', 'Open 50 pull requests', 'GitPullRequestArrow', 'activity', 'totalPullRequests', 50, 90),

  // Streaks
  a(10, 'consistency-king', 'Consistency King', 'Keep a 7-day contribution streak', 'Flame', 'streak', 'longestStreak', 7, 60),
  a(11, 'fortnight-flame', 'Fortnight Flame', 'Keep a 14-day contribution streak', 'FlameKindling', 'streak', 'longestStreak', 14, 90),
  a(12, 'month-of-code', 'Month of Code', 'Keep a 30-day contribution streak', 'CalendarCheck', 'streak', 'longestStreak', 30, 150),
  a(13, 'hundred-days', 'Hundred Days', 'Keep a 100-day contribution streak', 'Infinity', 'streak', 'longestStreak', 100, 400),
  a(14, 'regular', 'Regular', 'Be active on 100 different days', 'CalendarDays', 'streak', 'activeDays', 100, 80),
  a(15, 'steady-hand', 'Steady Hand', 'Hold a 70% consistency score', 'Gauge', 'streak', 'consistency', 70, 100),

  a(16, 'showing-up', 'Showing Up', 'Check in on GitRank 7 days in a row', 'Footprints', 'streak', 'visitLongest', 7, 50),
  a(17, 'creature-of-habit', 'Creature of Habit', 'Check in on GitRank 30 days in a row', 'Anchor', 'streak', 'visitLongest', 30, 160),
  a(18, 'regular-visitor', 'Regular Visitor', 'Check in on GitRank 100 times', 'DoorOpen', 'streak', 'visitTotal', 100, 120),

  // Open source
  a(20, 'outside-contributor', 'Outside Contributor', 'Get 3 PRs merged into repositories you do not own', 'Globe', 'open-source', 'externalMergedPullRequests', 3, 80),
  a(21, 'open-source-hero', 'Open Source Hero', 'Get 10 pull requests merged', 'GitMerge', 'open-source', 'mergedPullRequests', 10, 100),
  a(22, 'world-traveler', 'World Traveler', 'Contribute to 5 different external repositories', 'Plane', 'open-source', 'externalRepoCount', 5, 120),
  a(23, 'upstream', 'Upstream', 'Get 25 PRs merged into other people\u2019s projects', 'ArrowUpFromLine', 'open-source', 'externalMergedPullRequests', 25, 220),
  a(24, 'merge-machine', 'Merge Machine', 'Get 50 pull requests merged', 'Cog', 'open-source', 'mergedPullRequests', 50, 250),

  // Reviewing
  a(30, 'second-pair-of-eyes', 'Second Pair of Eyes', 'Complete 10 pull request reviews', 'Eye', 'review', 'totalReviews', 10, 40),
  a(31, 'reviewer', 'Reviewer', 'Complete 50 pull request reviews', 'MessagesSquare', 'review', 'totalReviews', 50, 120),
  a(32, 'review-veteran', 'Review Veteran', 'Complete 200 pull request reviews', 'ShieldCheck', 'review', 'totalReviews', 200, 300),

  // Community
  a(40, 'star-collector', 'Star Collector', 'Collect 50 stars across your repositories', 'Star', 'community', 'totalStars', 50, 90),
  a(41, 'constellation', 'Constellation', 'Collect 500 stars across your repositories', 'Sparkles', 'community', 'totalStars', 500, 250),
  a(42, 'breakout-repo', 'Breakout Repo', 'Have one repository with 100 stars', 'Rocket', 'community', 'topRepoStars', 100, 150),
  a(43, 'followed', 'Followed', 'Reach 50 followers', 'Users', 'community', 'followers', 50, 70),
  a(44, 'local-celebrity', 'Local Celebrity', 'Reach 500 followers', 'Megaphone', 'community', 'followers', 500, 220),

  // Craft
  a(50, 'bug-squasher', 'Bug Squasher', 'Close 10 issues', 'Bug', 'craft', 'closedIssues', 10, 60),
  a(51, 'closer', 'Closer', 'Close 50 issues', 'CircleCheckBig', 'craft', 'closedIssues', 50, 150),
  a(52, 'polyglot', 'Polyglot', 'Write code in 5 different languages', 'Languages', 'craft', 'languageCount', 5, 90),
  a(53, 'archivist', 'Archivist', 'Create 25 repositories', 'Library', 'craft', 'totalRepositories', 25, 140),
  a(54, 'issue-tracker', 'Issue Tracker', 'Open 25 issues', 'ClipboardList', 'craft', 'totalIssues', 25, 70),

  // Rhythm
  a(60, 'night-owl', 'Night Owl', 'Contribute after midnight, five times', 'Moon', 'rhythm', 'nightActivities', 5, 40),
  a(61, 'early-bird', 'Early Bird', 'Contribute before 8am, five times', 'Sunrise', 'rhythm', 'earlyBirdActivities', 5, 40),
  a(62, 'weekend-warrior', 'Weekend Warrior', 'Contribute on weekends ten times', 'Swords', 'rhythm', 'weekendActivities', 10, 60),
  a(63, 'big-day', 'Big Day', 'Make 20 contributions in a single day', 'Zap', 'rhythm', 'bestDay', 20, 70),
  a(64, 'marathon-day', 'Marathon Day', 'Make 50 contributions in a single day', 'Timer', 'rhythm', 'bestDay', 50, 160),

  // Ranking
  a(70, 'rising-star', 'Rising Star', 'Enter the global top 100', 'TrendingUp', 'ranking', 'rankTop', 100, 150),
  a(71, 'top-25', 'Top 25', 'Enter the global top 25', 'Medal', 'ranking', 'rankTop', 25, 250),
  a(72, 'podium', 'Podium', 'Reach the global top 3', 'Trophy', 'ranking', 'rankTop', 3, 400),
  a(73, 'number-one', 'Number One', 'Hold the top spot on the global board', 'Crown', 'ranking', 'rankTop', 1, 600),

  // Milestones
  a(80, 'four-digits', 'Four Digits', 'Reach a score of 1,000', 'Target', 'milestone', 'totalScore', 1000, 50),
  a(81, 'five-thousand', 'Five Thousand', 'Reach a score of 5,000', 'Mountain', 'milestone', 'totalScore', 5000, 150),
  a(82, 'ten-thousand', 'Ten Thousand', 'Reach a score of 10,000', 'Landmark', 'milestone', 'totalScore', 10000, 400),
];

// Rarity tier by difficulty (XP reward). The UI also shows the live share of developers holding each badge.
export const TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const tierFor = (points) => (points <= 50 ? 'common' : points <= 100 ? 'uncommon' : points <= 160 ? 'rare' : points <= 300 ? 'epic' : 'legendary');

// Level curve: level n starts at 50 * (n-1)^2 XP.
export const levelFor = (xp) => {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const floor = 50 * (level - 1) ** 2, next = 50 * level ** 2;
  return { level, xp, floor, next, progress: Math.min(1, (xp - floor) / (next - floor)) };
};
