import { User } from '../models/User.js';
import { UserStats } from '../models/UserStats.js';
import { GitHubActivity } from '../models/GitHubActivity.js';
import { UserAchievement } from '../models/UserAchievement.js';
import { Achievement } from '../models/Achievement.js';
import { getLeaderboard, rankOf } from '../services/leaderboard/index.js';
import { developerProfile, developerStats, getDeveloperByUsername, scoreBreakdown, publicUser } from '../services/dev.js';
import { achievementsForUser, holderStats } from '../services/achievements/index.js';
import { CATEGORIES, tierFor } from '../services/achievements/definitions.js';
import { describeRules } from '../services/scoring/engine.js';
import { getScoringConfig } from '../config/scoring.js';
import { COUNTRIES, normalizeCountry, normalizeLanguage } from '../utils/normalize.js';
import { seasonsOverview } from '../services/seasons.js';
import { cached } from '../utils/cache.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

export const leaderboard = asyncHandler(async (req, res) => {
  const category = req.params.category;
  const data = await getLeaderboard(category, req.query);
  const { ranks, ...rest } = data;
  const me = req.user ? { rank: ranks[String(req.user._id)] || null, username: req.user.githubUsername } : null;
  res.json({ ...rest, me });
});

export const discover = asyncHandler(async (req, res) => {
  const { search, language, country, page, limit } = req.query;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const f = { isPublic: true };
  if (language) f.languages = new RegExp(`^${esc(language)}$`, 'i');
  if (country) f.country = new RegExp(`^${esc(country)}$`, 'i');
  if (search) f.$or = [{ name: new RegExp(esc(search), 'i') }, { githubUsername: new RegExp(esc(search), 'i') }];
  const [users, total] = await Promise.all([
    User.find(f).sort({ totalScore: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(f),
  ]);
  const stats = await UserStats.find({ userId: { $in: users.map((u) => u._id) } }).lean();
  const sm = new Map(stats.map((s) => [String(s.userId), s]));
  res.json({ total, page, pages: Math.max(1, Math.ceil(total / limit)), items: users.map((u) => ({ ...publicUser(u), streak: sm.get(String(u._id))?.currentStreak || 0, contributions: sm.get(String(u._id))?.totalContributions || 0 })) });
});

export const quickSearch = asyncHandler(async (req, res) => {
  const q = req.query.q;
  const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const users = await User.find({ isPublic: true, $or: [{ name: new RegExp(esc, 'i') }, { githubUsername: new RegExp(esc, 'i') }] }).sort({ totalScore: -1 }).limit(6).lean();
  res.json({ items: users.map((u) => ({ username: u.githubUsername, name: u.name || u.githubUsername, avatar: u.avatar, score: u.totalScore, rank: u.currentRank })) });
});

export const developer = asyncHandler(async (req, res) => {
  const user = await getDeveloperByUsername(req.params.username);
  res.json(await developerProfile(user));
});
export const developerStatsCtrl = asyncHandler(async (req, res) => {
  const user = await getDeveloperByUsername(req.params.username);
  const [s, b] = await Promise.all([developerStats(user), scoreBreakdown(user._id)]);
  const stats = await UserStats.findOne({ userId: user._id }).lean();
  res.json({ ...s, breakdown: b.breakdown, calendar: stats?.calendar || [], languages: stats?.languageStats || [] });
});
export const developerActivities = asyncHandler(async (req, res) => {
  const user = await getDeveloperByUsername(req.params.username);
  const { page, limit, type } = req.query;
  const filter = { userId: user._id, eventType: type || { $ne: 'commit' } };
  const [items, total] = await Promise.all([
    GitHubActivity.find(filter).sort({ activityDate: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    GitHubActivity.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const achievementsAll = asyncHandler(async (req, res) => {
  const [defs, holders] = await Promise.all([Achievement.find().sort({ order: 1 }).lean(), holderStats()]);
  res.json({ categories: CATEGORIES, items: defs.map((d) => ({ ...d, tier: tierFor(d.points), holders: holders.byId.get(String(d._id)) || 0, percent: holders.total ? Math.round(((holders.byId.get(String(d._id)) || 0) / holders.total) * 1000) / 10 : 0 })) });
});
export const achievementsMine = asyncHandler(async (req, res) => res.json(await achievementsForUser(req.user._id)));

export const compare = asyncHandler(async (req, res) => {
  const names = req.query.users;
  if (names.length !== 2) throw new ApiError(400, 'Provide exactly two usernames');
  const out = await Promise.all(names.map(async (n) => {
    const u = await getDeveloperByUsername(n);
    const [p, b] = await Promise.all([developerProfile(u), scoreBreakdown(u._id)]);
    const stats = await UserStats.findOne({ userId: u._id }).lean();
    return { ...p, breakdown: b.breakdown, languageStats: stats?.languageStats || [] };
  }));
  res.json({ developers: out });
});

export const feed = asyncHandler(async (req, res) => {
  const { type, page, limit } = req.query;
  const nowD = new Date();
  const typeMap = { merged: ['pr_merged', 'external_contribution'], repos: ['repo_created'], stars: ['star_received'], reviews: ['pr_review'], issues: ['issue_closed'] };
  const types = type && typeMap[type] ? typeMap[type] : ['pr_merged', 'repo_created', 'star_received', 'pr_review', 'issue_closed'];
  const skip = (page - 1) * limit;
  const items = [];
  if (type !== 'achievements') {
    const acts = await GitHubActivity.find({ eventType: { $in: types }, pointsAwarded: { $gt: 0 }, activityDate: { $lte: nowD } }).sort({ activityDate: -1 }).limit(skip + limit).lean();
    for (const a of acts) items.push({ id: String(a._id), type: a.eventType, userId: String(a.userId), description: a.description, repository: a.repository, url: a.url, date: a.activityDate, count: a.metadata?.count });
  }
  if (!type || type === 'achievements') {
    const ua = await UserAchievement.find({}).sort({ unlockedAt: -1 }).limit(skip + limit).populate('achievementId').lean();
    for (const x of ua) if (x.achievementId) items.push({ id: String(x._id), type: 'achievement', userId: String(x.userId), description: `Unlocked ${x.achievementId.name}`, badge: x.achievementId.icon, date: x.unlockedAt });
  }
  items.sort((a, b) => new Date(b.date) - new Date(a.date));
  const slice = items.slice(skip, skip + limit);
  const users = await User.find({ _id: { $in: slice.map((i) => i.userId) }, isPublic: true }).lean();
  const um = new Map(users.map((u) => [String(u._id), u]));
  res.json({
    page, hasMore: items.length > skip + limit,
    items: slice.filter((i) => um.has(i.userId)).map((i) => { const u = um.get(i.userId); return { ...i, user: { username: u.githubUsername, name: u.name || u.githubUsername, avatar: u.avatar } }; }),
  });
});

export const platformStats = asyncHandler(async (req, res) => {
  const data = await cached('lb:platform', 120_000, async () => {
    const [developers, agg, countries, langs] = await Promise.all([
      User.countDocuments({ isPublic: true }),
      GitHubActivity.aggregate([{ $group: { _id: null, points: { $sum: '$pointsAwarded' }, events: { $sum: 1 }, merged: { $sum: { $cond: [{ $eq: ['$eventType', 'pr_merged'] }, 1, 0] } } } }]),
      User.distinct('country', { country: { $ne: '' } }),
      User.distinct('languages'),
    ]);
    return { developers, events: agg[0]?.events || 0, mergedPullRequests: agg[0]?.merged || 0, points: Math.round(agg[0]?.points || 0), countries: [...new Set(countries.map(normalizeCountry).filter(Boolean))].sort((a, b) => a.localeCompare(b)), languages: [...new Set(langs.map(normalizeLanguage).filter(Boolean))].sort((a, b) => a.localeCompare(b)) };
  });
  res.json(data);
});

export const seasons = asyncHandler(async (req, res) => {
  const data = await seasonsOverview();
  const me = req.user ? await rankOf(req.user._id, 'season') : null;
  res.json({ ...data, me: me ? { rank: me } : null });
});
export const countryList = (req, res) => res.json({ items: COUNTRIES });
export const scoringRules = (req, res) => res.json(describeRules(getScoringConfig()));
