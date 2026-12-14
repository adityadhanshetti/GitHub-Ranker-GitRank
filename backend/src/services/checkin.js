import { CheckIn } from '../models/CheckIn.js';
import { UserStats } from '../models/UserStats.js';
import { evaluateAchievements } from './achievements/index.js';
import { invalidate } from '../utils/cache.js';
import { ApiError } from '../utils/ApiError.js';
import { dayKey } from '../utils/dates.js';

export const RESTORES_PER_MONTH = 3;
const DAY = 86400000;
const diffDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const addDays = (d, n) => dayKey(Date.parse(d) + n * DAY);

// Restores refill on the first check-in or status read of a new month.
function refill(stats, today) {
  const m = today.slice(0, 7);
  if (stats.restoreMonth !== m) { stats.restoreMonth = m; stats.restoresLeft = RESTORES_PER_MONTH; }
}

async function load(userId) {
  return (await UserStats.findOne({ userId })) || new UserStats({ userId });
}

export async function checkInStatus(userId, today = dayKey(new Date())) {
  const stats = await load(userId);
  refill(stats, today);
  const last = stats.visitLastDay;
  const checkedToday = last === today;
  const missed = !last || checkedToday ? 0 : Math.max(0, diffDays(last, today) - 1);
  const canRestore = !checkedToday && missed >= 1 && stats.visitStreak > 0 && missed <= stats.restoresLeft;

  // last 14 days for the little strip
  const from = addDays(today, -13);
  const rows = await CheckIn.find({ userId, day: { $gte: from } }).lean();
  const by = new Map(rows.map((r) => [r.day, r]));
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(from, i); const r = by.get(d);
    return { day: d, state: r ? (r.restored ? 'restored' : 'in') : d === today ? 'today' : 'missed' };
  });

  return {
    today, checkedToday,
    streak: stats.visitStreak || 0, longest: stats.visitLongest || 0, total: stats.visitTotal || 0,
    streakAtRisk: missed >= 1 && stats.visitStreak > 0,
    missed, canRestore, restoreCost: canRestore ? missed : 0,
    restoresLeft: stats.restoresLeft, restoresPerMonth: RESTORES_PER_MONTH,
    days,
  };
}

export async function checkIn(userId, { restore = false } = {}, today = dayKey(new Date())) {
  const stats = await load(userId);
  refill(stats, today);
  const last = stats.visitLastDay;
  if (last === today) return checkInStatus(userId, today);

  const missed = last ? Math.max(0, diffDays(last, today) - 1) : 0;
  let streak;
  if (!last) streak = 1;
  else if (missed === 0) streak = stats.visitStreak + 1;
  else if (restore) {
    if (stats.visitStreak < 1 || missed > stats.restoresLeft) throw new ApiError(400, 'Not enough restores to cover the missed days');
    stats.restoresLeft -= missed;
    const docs = Array.from({ length: missed }, (_, i) => ({ userId, day: addDays(last, i + 1), restored: true }));
    await CheckIn.insertMany(docs, { ordered: false }).catch(() => {});
    streak = stats.visitStreak + missed + 1;
  } else streak = 1;

  try { await CheckIn.create({ userId, day: today }); } catch (e) { if (e.code !== 11000) throw e; return checkInStatus(userId, today); }
  stats.visitStreak = streak;
  stats.visitLongest = Math.max(stats.visitLongest || 0, streak);
  stats.visitTotal = (stats.visitTotal || 0) + 1;
  stats.visitLastDay = today;
  await stats.save();
  await evaluateAchievements(userId);
  invalidate('dev:');
  return checkInStatus(userId, today);
}
