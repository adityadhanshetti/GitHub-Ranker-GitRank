import { z } from 'zod';
import { User } from '../models/User.js';
import { UserStats } from '../models/UserStats.js';
import { GitHubActivity } from '../models/GitHubActivity.js';
import { UserAchievement } from '../models/UserAchievement.js';
import { achievementsForUser } from '../services/achievements/index.js';
import { developerStats, scoreBreakdown } from '../services/dev.js';
import { syncUser } from '../services/github/sync.js';
import { invalidate } from '../utils/cache.js';
import { Repository } from '../models/Repository.js';
import { THEMES } from '../services/themes.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const meShape = (u) => ({ id: u._id, username: u.githubUsername, name: u.name, avatar: u.avatar, bio: u.bio, location: u.location, country: u.country, portfolio: u.portfolio, languages: u.languages, interests: u.interests, role: u.role, onboarded: u.onboarded, profileTheme: u.profileTheme || 'amber', isPublic: u.isPublic, preferences: u.preferences, score: u.totalScore, rank: u.currentRank });

export const me = asyncHandler(async (req, res) => {
  const [stats, ach] = await Promise.all([UserStats.findOne({ userId: req.user._id }).lean(), achievementsForUser(req.user._id)]);
  res.json({ user: meShape(req.user), sync: { status: stats?.syncStatus || 'idle', lastSyncedAt: stats?.lastSyncedAt, error: stats?.syncError, limited: stats?.privateDataLimited || false }, level: { level: ach.level, xp: ach.xp, progress: ach.progress, next: ach.next } });
});

export const overview = asyncHandler(async (req, res) => {
  const { stats, ranks } = await developerStats(req.user);
  const breakdown = await scoreBreakdown(req.user._id);
  const ach = await achievementsForUser(req.user._id);
  const next = ach.items.filter((a) => !a.unlocked).sort((a, b) => b.progress.ratio - a.progress.ratio)[0] || null;
  res.json({
    score: req.user.totalScore, ranks, stats, breakdown,
    level: { level: ach.level, xp: ach.xp, progress: ach.progress, next: ach.next },
    nextAchievement: next,
    comparison: { weeklyPoints: stats.weeklyPoints || 0, previousWeekPoints: stats.previousWeekPoints || 0 },
  });
});

export const myActivity = asyncHandler(async (req, res) => {
  const { page, limit, type } = req.query;
  const filter = { userId: req.user._id, ...(type ? { eventType: type } : {}) };
  const [items, total] = await Promise.all([
    GitHubActivity.find(filter).sort({ activityDate: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    GitHubActivity.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const analytics = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const [weekly, monthly, daily, stats] = await Promise.all([
    GitHubActivity.aggregate([{ $match: { userId, activityDate: { $gte: new Date(now - 84 * 864e5) } } }, { $group: { _id: { $dateTrunc: { date: '$activityDate', unit: 'week', startOfWeek: 'monday' } }, points: { $sum: '$pointsAwarded' }, events: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    GitHubActivity.aggregate([{ $match: { userId, activityDate: { $gte: new Date(now - 365 * 864e5) } } }, { $group: { _id: { $dateTrunc: { date: '$activityDate', unit: 'month' } }, points: { $sum: '$pointsAwarded' }, events: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    GitHubActivity.aggregate([{ $match: { userId, activityDate: { $gte: new Date(now - 30 * 864e5) } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$activityDate' } }, points: { $sum: '$pointsAwarded' } } }, { $sort: { _id: 1 } }]),
    UserStats.findOne({ userId }).lean(),
  ]);
  const total = (stats?.languageStats || []).reduce((s, l) => s + l.bytes, 0) || 1;
  const m = stats?.monthlyPoints || 0;
  res.json({
    calendar: stats?.calendar || [],
    weekly: weekly.map((w) => ({ week: w._id, points: Math.round(w.points), events: w.events })),
    monthly: monthly.map((w) => ({ month: w._id, points: Math.round(w.points), events: w.events })),
    trend: daily.map((d) => ({ date: d._id, points: Math.round(d.points) })),
    languages: (stats?.languageStats || []).map((l) => ({ name: l.name, share: Math.round((l.bytes / total) * 1000) / 10 })),
    periods: { weekly: { current: stats?.weeklyPoints || 0, previous: stats?.previousWeekPoints || 0 }, monthly: { current: m } },
  });
});

export const sync = asyncHandler(async (req, res) => {
  // Respond right away; sync runs in the background and the client polls /auth/me for status.
  syncUser(req.user._id).catch(() => {});
  res.status(202).json({ status: 'syncing' });
});

export const repositories = asyncHandler(async (req, res) => {
  res.json({ items: await Repository.find({ userId: req.user._id }).sort({ stars: -1 }).limit(100).lean() });
});

export const contributions = asyncHandler(async (req, res) => {
  const s = await UserStats.findOne({ userId: req.user._id }).lean();
  res.json({ calendar: s?.calendar || [], total: s?.totalContributions || 0, limited: s?.privateDataLimited || false, lastSyncedAt: s?.lastSyncedAt });
});

const list = z.array(z.string().trim().min(1).max(40)).max(20);
export const profileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  bio: z.string().trim().max(280).optional(),
  location: z.string().trim().max(80).optional(),
  country: z.string().trim().max(60).optional(),
  portfolio: z.union([z.literal(''), z.string().trim().url().max(200)]).optional(),
  languages: list.optional(),
  interests: list.optional(),
  onboarded: z.boolean().optional(),
  profileTheme: z.string().trim().max(20).optional(),
}).strict();
export const prefsSchema = z.object({ isPublic: z.boolean().optional(), notifications: z.boolean().optional(), theme: z.enum(['dark', 'light']).optional() }).strict();

export const themes = asyncHandler(async (req, res) => {
  const { level } = await achievementsForUser(req.user._id);
  res.json({ level, selected: req.user.profileTheme || 'amber', items: THEMES.map((t) => ({ ...t, unlocked: level >= t.level })) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  if (req.body.profileTheme !== undefined) {
    const theme = THEMES.find((t) => t.key === req.body.profileTheme);
    if (!theme) throw new ApiError(400, 'Unknown theme');
    const { level } = await achievementsForUser(req.user._id);
    if (level < theme.level) throw new ApiError(403, `${theme.name} unlocks at level ${theme.level}`);
  }
  Object.assign(req.user, req.body);
  await req.user.save();
  invalidate('dev:'); invalidate('lb:');
  res.json({ user: meShape(req.user) });
});
export const updatePreferences = asyncHandler(async (req, res) => {
  const { isPublic, ...prefs } = req.body;
  if (isPublic !== undefined) req.user.isPublic = isPublic;
  Object.assign(req.user.preferences, prefs);
  await req.user.save();
  invalidate('lb:'); invalidate('dev:');
  res.json({ user: meShape(req.user) });
});

export const notifications = asyncHandler(async (req, res) => {
  const items = await UserAchievement.find({ userId: req.user._id }).sort({ unlockedAt: -1 }).limit(15).populate('achievementId').lean();
  res.json({ items: items.filter((i) => i.achievementId).map((i) => ({ id: i._id, title: `Unlocked ${i.achievementId.name}`, description: i.achievementId.description, icon: i.achievementId.icon, date: i.unlockedAt, seen: i.seen })), unseen: items.filter((i) => !i.seen).length });
});
export const markNotificationsSeen = asyncHandler(async (req, res) => {
  await UserAchievement.updateMany({ userId: req.user._id, seen: false }, { $set: { seen: true } });
  res.json({ ok: true });
});
