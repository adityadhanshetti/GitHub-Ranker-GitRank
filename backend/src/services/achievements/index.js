import { Achievement } from '../../models/Achievement.js';
import { UserAchievement } from '../../models/UserAchievement.js';
import { UserStats } from '../../models/UserStats.js';
import { User } from '../../models/User.js';
import { cached } from '../../utils/cache.js';
import { ACHIEVEMENTS, CATEGORIES, levelFor, tierFor } from './definitions.js';

export async function ensureAchievements() {
  // drop badges that were removed from the catalogue, keep everything else
  await Achievement.deleteMany({ key: { $nin: ACHIEVEMENTS.map((x) => x.key) } });
  await Achievement.bulkWrite(ACHIEVEMENTS.map((a) => ({ updateOne: { filter: { key: a.key }, update: { $set: a }, upsert: true } })));
}

function metricValue(metric, stats, user) {
  if (metric === 'totalScore') return user.totalScore || 0;
  if (metric === 'rankTop') return user.currentRank > 0 ? Math.max(0, 101 - user.currentRank) : 0; // value reaches threshold(=1) when rank<=100
  return stats?.[metric] || 0;
}
const thresholdFor = (c) => (c.metric === 'rankTop' ? 1 : c.threshold);
const displayValue = (c, stats, user) => (c.metric === 'rankTop' ? (user.currentRank > 0 && user.currentRank <= c.threshold ? 1 : 0) : metricValue(c.metric, stats, user));

export async function evaluateAchievements(userId) {
  const [user, stats, defs, owned] = await Promise.all([
    User.findById(userId), UserStats.findOne({ userId }), Achievement.find().lean(), UserAchievement.find({ userId }).lean(),
  ]);
  if (!user) return [];
  const have = new Set(owned.map((o) => String(o.achievementId)));
  const unlocked = [];
  for (const d of defs) {
    if (have.has(String(d._id))) continue;
    const ok = d.criteria.metric === 'rankTop'
      ? user.currentRank > 0 && user.currentRank <= d.criteria.threshold
      : metricValue(d.criteria.metric, stats, user) >= d.criteria.threshold;
    if (ok) unlocked.push({ userId, achievementId: d._id });
  }
  if (unlocked.length) await UserAchievement.insertMany(unlocked, { ordered: false }).catch(() => {});
  return unlocked;
}

// How many developers hold each badge, for the "held by N%" label.
export const holderStats = () => cached('lb:holders', 60_000, async () => {
  const [rows, total] = await Promise.all([UserAchievement.aggregate([{ $group: { _id: '$achievementId', n: { $sum: 1 } } }]), User.countDocuments({})]);
  return { total, byId: new Map(rows.map((r) => [String(r._id), r.n])) };
});

/** All achievements with unlock state and progress for one user, plus level/XP. */
export async function achievementsForUser(userId) {
  const [user, stats, defs, owned, holders] = await Promise.all([
    User.findById(userId).lean(), UserStats.findOne({ userId }).lean(), Achievement.find().sort({ order: 1 }).lean(), UserAchievement.find({ userId }).lean(), holderStats(),
  ]);
  const map = new Map(owned.map((o) => [String(o.achievementId), o]));
  let xp = 0;
  const items = defs.map((d) => {
    const o = map.get(String(d._id));
    if (o) xp += d.points;
    const value = displayValue(d.criteria, stats, user || {});
    const target = d.criteria.metric === 'rankTop' ? 1 : d.criteria.threshold;
    return { ...d, tier: tierFor(d.points), percent: holders.total ? Math.round(((holders.byId.get(String(d._id)) || 0) / holders.total) * 1000) / 10 : 0, unlocked: Boolean(o), unlockedAt: o?.unlockedAt, progress: { value: Math.min(value, target), target, ratio: Math.min(1, target ? value / target : 0) } };
  });
  xp += Math.round((user?.totalScore || 0) / 10) + (stats?.visitTotal || 0) * 2; // 2 XP per daily check-in
  return { items, categories: CATEGORIES, ...levelFor(xp) };
}
