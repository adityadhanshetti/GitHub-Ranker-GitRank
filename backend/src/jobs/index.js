import cron from 'node-cron';
import { User } from '../models/User.js';
import { UserStats } from '../models/UserStats.js';
import { ScoreHistory } from '../models/ScoreHistory.js';
import { syncUser } from '../services/github/sync.js';
import { recomputeRanks, recomputeUser } from '../services/scoring/recompute.js';
import { invalidate } from '../utils/cache.js';
import { dayKey } from '../utils/dates.js';
import { logger } from '../utils/logger.js';

// Syncs a small batch of the stalest real accounts each run, to stay inside GitHub rate limits.
async function syncStale() {
  const cutoff = new Date(Date.now() - 6 * 3600_000);
  const stale = await UserStats.find({ $or: [{ lastSyncedAt: { $lt: cutoff } }, { lastSyncedAt: null }], syncStatus: { $ne: 'syncing' } }).sort({ lastSyncedAt: 1 }).limit(10).lean();
  for (const s of stale) {
    const u = await User.findById(s.userId, { isDemo: 1 }).lean();
    if (!u || u.isDemo) continue;
    try { await syncUser(s.userId); } catch (e) { logger.warn('Scheduled sync failed', String(s.userId), e.message); }
  }
}

async function dailySnapshot() {
  await recomputeRanks();
  const day = dayKey(new Date());
  const users = await User.find({}, { totalScore: 1, currentRank: 1 }).lean();
  await ScoreHistory.bulkWrite(users.map((u) => ({ updateOne: { filter: { userId: u._id, period: 'daily', day }, update: { $set: { score: u.totalScore, rank: u.currentRank, recordedAt: new Date() } }, upsert: true } })));
  // rank movement compares against the previous snapshot
  await User.bulkWrite(users.map((u) => ({ updateOne: { filter: { _id: u._id }, update: { $set: { rankSnapshot: u.currentRank } } } })));
  invalidate('lb:');
  logger.info(`Daily snapshot recorded for ${users.length} users`);
}

async function rescoreAll() {
  const users = await User.find({}, { _id: 1 }).lean();
  for (const u of users) await recomputeUser(u._id);
  invalidate('lb:');
}

export function startJobs() {
  cron.schedule('*/20 * * * *', () => syncStale().catch((e) => logger.error('syncStale', e)));
  cron.schedule('5 0 * * *', () => dailySnapshot().catch((e) => logger.error('dailySnapshot', e)));
  // window scores (weekly/monthly) age out over time, so refresh aggregates nightly
  cron.schedule('30 0 * * *', () => rescoreAll().catch((e) => logger.error('rescoreAll', e)));
  logger.info('Background jobs scheduled');
}
export { dailySnapshot };
