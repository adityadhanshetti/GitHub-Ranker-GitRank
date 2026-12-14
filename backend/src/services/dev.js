import { User } from '../models/User.js';
import { UserStats } from '../models/UserStats.js';
import { Repository } from '../models/Repository.js';
import { ScoreHistory } from '../models/ScoreHistory.js';
import { UserAchievement } from '../models/UserAchievement.js';
import { GitHubActivity } from '../models/GitHubActivity.js';
import { cached } from '../utils/cache.js';
import { rankOf } from './leaderboard/index.js';
import { achievementsForUser } from './achievements/index.js';
import { scoreActivities, describeRules } from './scoring/engine.js';
import { getTheme } from './themes.js';
import { tierFor } from './achievements/definitions.js';
import { notFound } from '../utils/ApiError.js';

export async function getDeveloperByUsername(username) {
  const user = await User.findOne({ githubUsername: username.toLowerCase(), isPublic: true }).lean();
  if (!user) throw notFound('Developer');
  return user;
}

const publicUser = (u) => ({ id: u._id, username: u.githubUsername, name: u.name || u.githubUsername, avatar: u.avatar, bio: u.bio, location: u.location, country: u.country, portfolio: u.portfolio, languages: u.languages, interests: u.interests, joinedAt: u.createdAt, score: u.totalScore, rank: u.currentRank, role: u.role, theme: u.profileTheme || 'amber' });

export async function developerStats(user) {
  const [stats, weeklyRank, monthlyRank] = await Promise.all([
    UserStats.findOne({ userId: user._id }).lean(), rankOf(user._id, 'weekly'), rankOf(user._id, 'monthly'),
  ]);
  return { stats: stats || {}, ranks: { global: user.currentRank || null, weekly: weeklyRank, monthly: monthlyRank } };
}

export async function developerProfile(user) {
  return cached(`dev:${user._id}`, 60_000, async () => {
    const [{ stats, ranks }, repos, history, ua, ach] = await Promise.all([
      developerStats(user),
      Repository.find({ userId: user._id, isFork: false }).sort({ stars: -1 }).limit(6).lean(),
      ScoreHistory.find({ userId: user._id, period: 'daily' }).sort({ day: 1 }).limit(90).lean(),
      UserAchievement.find({ userId: user._id }).populate('achievementId').lean(),
      achievementsForUser(user._id),
    ]);
    return {
      developer: publicUser(user), stats, ranks, theme: getTheme(user.profileTheme),
      repositories: repos,
      history: history.map((h) => ({ date: h.day, score: h.score, rank: h.rank })),
      badges: ua.filter((x) => x.achievementId).map((x) => ({ key: x.achievementId.key, name: x.achievementId.name, icon: x.achievementId.icon, description: x.achievementId.description, tier: tierFor(x.achievementId.points), unlockedAt: x.unlockedAt })),
      level: { level: ach.level, xp: ach.xp, progress: ach.progress, next: ach.next },
    };
  });
}

export async function scoreBreakdown(userId) {
  const acts = await GitHubActivity.find({ userId }).lean();
  const { breakdown, total } = scoreActivities(acts);
  return { total, breakdown, rules: describeRules() };
}

export { publicUser };
