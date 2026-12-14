import { GitHubActivity } from '../../models/GitHubActivity.js';
import { User } from '../../models/User.js';
import { UserStats } from '../../models/UserStats.js';
import { cached } from '../../utils/cache.js';
import { periodStart } from '../../utils/dates.js';
import { isValidSeasonKey, seasonInfo, seasonKeyFor } from '../seasons.js';

export const CATEGORIES = ['global', 'weekly', 'monthly', 'season', 'all-time', 'consistency', 'open-source', 'reviewers', 'rising'];
const TTL = 60_000;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function userFilter({ language, country, search }) {
  const f = { isPublic: true };
  if (language) f.languages = new RegExp(`^${esc(language)}$`, 'i');
  if (country) f.country = new RegExp(`^${esc(country)}$`, 'i');
  if (search) { const r = new RegExp(esc(search), 'i'); f.$or = [{ name: r }, { githubUsername: r }]; }
  return f;
}

// Score earned in a time window, grouped by user. Uses the {activityDate} index.
async function windowScores(since, extraMatch = {}, until = null) {
  const match = { pointsAwarded: { $gt: 0 }, ...extraMatch };
  if (since) match.activityDate = { $gte: since, ...(until ? { $lt: until } : {}) };
  const rows = await GitHubActivity.aggregate([
    { $match: match },
    { $group: { _id: '$userId', points: { $sum: '$pointsAwarded' }, commits: { $sum: { $cond: [{ $eq: ['$eventType', 'commit'] }, { $ifNull: ['$metadata.count', 1] }, 0] } }, prs: { $sum: { $cond: [{ $eq: ['$eventType', 'pr_opened'] }, 1, 0] } }, reviews: { $sum: { $cond: [{ $eq: ['$eventType', 'pr_review'] }, 1, 0] } }, external: { $sum: { $cond: [{ $eq: ['$eventType', 'external_contribution'] }, 1, 0] } }, activities: { $sum: 1 } } },
  ]);
  return rows;
}

async function build(category, query) {
  const { page = 1, limit = 25 } = query;
  const filter = userFilter(query);
  let rows; // [{userId, value, extra}]

  if (category === 'consistency' || category === 'rising') {
    const stats = await UserStats.find({}).lean();
    rows = stats.map((s) => ({
      userId: String(s.userId),
      value: category === 'consistency' ? s.consistency * 1000 + s.currentStreak : s.weeklyPoints - s.previousWeekPoints,
      display: category === 'consistency' ? `${s.consistency}%` : `${s.weeklyPoints - s.previousWeekPoints >= 0 ? '+' : ''}${s.weeklyPoints - s.previousWeekPoints}`,
      stats: s,
    }));
  } else if (category === 'open-source' || category === 'reviewers') {
    const type = category === 'reviewers' ? 'pr_review' : 'external_contribution';
    const agg = await GitHubActivity.aggregate([{ $match: { eventType: type, pointsAwarded: { $gt: 0 } } }, { $group: { _id: '$userId', n: { $sum: 1 }, points: { $sum: '$pointsAwarded' } } }]);
    rows = agg.map((r) => ({ userId: String(r._id), value: r.n * 1000 + r.points, display: String(r.n) }));
  } else if (category === 'season') {
    // Seasons reward what you did inside the window, so passively collected stars are left out.
    const key = isValidSeasonKey(query.season || '') ? query.season : seasonKeyFor();
    const sn = seasonInfo(key);
    const w = await windowScores(sn.start, { eventType: { $ne: 'star_received' } }, sn.endExclusive);
    rows = w.map((r) => ({ userId: String(r._id), value: r.points, display: String(Math.round(r.points)), win: r }));
  } else if (category === 'weekly' || category === 'monthly') {
    const w = await windowScores(periodStart(category));
    rows = w.map((r) => ({ userId: String(r._id), value: r.points, display: String(Math.round(r.points)), win: r }));
  } else {
    // global / all-time: use the maintained totalScore which has an index
    const us = await User.find(filter, { totalScore: 1 }).lean();
    rows = us.map((u) => ({ userId: String(u._id), value: u.totalScore, display: String(u.totalScore) }));
  }

  const users = await User.find({ ...filter, _id: { $in: rows.map((r) => r.userId) } }).lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const stats = await UserStats.find({ userId: { $in: users.map((u) => u._id) } }).lean();
  const sById = new Map(stats.map((s) => [String(s.userId), s]));

  const ranked = rows.filter((r) => byId.has(r.userId) && r.value > 0).sort((a, b) => b.value - a.value || a.userId.localeCompare(b.userId));
  const total = ranked.length;
  const start = (page - 1) * limit;
  const entries = ranked.slice(start, start + limit).map((r, i) => {
    const u = byId.get(r.userId); const s = sById.get(r.userId) || {};
    const rank = start + i + 1;
    return {
      rank, userId: r.userId,
      movement: category === 'global' || category === 'all-time' ? (u.rankSnapshot ? u.rankSnapshot - u.currentRank : 0) : 0,
      name: u.name || u.githubUsername, username: u.githubUsername, avatar: u.avatar, country: u.country, languages: u.languages?.slice(0, 3),
      score: ['weekly', 'monthly', 'season'].includes(category) ? Math.round(r.value) : u.totalScore,
      metric: r.display,
      commits: r.win ? r.win.commits : s.totalCommits || 0,
      pullRequests: r.win ? r.win.prs : s.totalPullRequests || 0,
      contributions: r.win ? r.win.activities : s.totalContributions || 0,
      streak: s.currentStreak || 0,
    };
  });
  return { category, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)), entries, ranks: Object.fromEntries(ranked.slice(0, 5000).map((r, i) => [r.userId, i + 1])) };
}

export async function getLeaderboard(category, query) {
  const key = `lb:${category}:${JSON.stringify(query)}`;
  const data = await cached(key, TTL, () => build(category, query));
  return data;
}

/** Rank of a single user within a category (no filters). */
export async function rankOf(userId, category) {
  const data = await cached(`lb:rank:${category}`, TTL, () => build(category, { page: 1, limit: 1 }));
  return data.ranks[String(userId)] || null;
}
