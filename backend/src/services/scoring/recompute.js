import { GitHubActivity } from '../../models/GitHubActivity.js';
import { UserStats } from '../../models/UserStats.js';
import { User } from '../../models/User.js';
import { scoreActivities } from './engine.js';
import { daysAgo, dayKey } from '../../utils/dates.js';
import { Repository } from '../../models/Repository.js';
import { evaluateAchievements } from '../achievements/index.js';

export function computeStreaks(calendar) {
  const days = new Map(calendar.map((d) => [d.date, d.count]));
  const sortedDates = [...days.keys()].sort();
  let longest = 0, run = 0, prev = null;
  for (const d of sortedDates) {
    if (days.get(d) > 0) {
      run = prev && (new Date(d) - new Date(prev)) / 86400000 === 1 ? run + 1 : 1;
      longest = Math.max(longest, run); prev = d;
    } else { run = 0; prev = null; }
  }
  // current streak: walk back from today (today may still be empty)
  let current = 0;
  let cursor = new Date();
  if (!(days.get(dayKey(cursor)) > 0)) cursor = daysAgo(1, cursor);
  while (days.get(dayKey(cursor)) > 0) { current++; cursor = daysAgo(1, cursor); }
  const last90 = [...Array(90)].filter((_, i) => days.get(dayKey(daysAgo(i))) > 0).length;
  return { current, longest, consistency: Math.round((last90 / 90) * 100) };
}

/** Re-scores every stored activity for a user and refreshes cached aggregates. */
export async function recomputeUser(userId) {
  const acts = await GitHubActivity.find({ userId }).lean();
  const { awards, breakdown, total } = scoreActivities(acts);
  const ops = acts.filter((a) => (awards.get(String(a._id)) ?? 0) !== a.pointsAwarded).map((a) => ({
    updateOne: { filter: { _id: a._id }, update: { $set: { pointsAwarded: awards.get(String(a._id)) ?? 0 } } },
  }));
  if (ops.length) await GitHubActivity.bulkWrite(ops);

  const stats = (await UserStats.findOne({ userId })) || new UserStats({ userId });
  const c = (t) => breakdown[t]?.count || 0;
  const weekAgo = daysAgo(7), twoWeeks = daysAgo(14), monthAgo = daysAgo(30);
  let weekly = 0, monthly = 0, prevWeek = 0, night = 0, early = 0, weekend = 0, externalMerged = 0, contributions = 0;
  const externalRepos = new Set();
  for (const a of acts) {
    const p = awards.get(String(a._id)) || 0; const d = new Date(a.activityDate);
    if (d >= weekAgo) weekly += p; else if (d >= twoWeeks) prevWeek += p;
    if (d >= monthAgo) monthly += p;
    if (a.eventType !== 'star_received' && a.eventType !== 'repo_created') {
      // commit records are per-day batches with no real time of day, so time-based badges skip them
      if (a.eventType !== 'commit') {
        const h = d.getUTCHours(); const dow = d.getUTCDay();
        if (h < 5) night++; else if (h >= 5 && h < 8) early++;
        if (dow === 0 || dow === 6) weekend++;
      }
    }
    if (a.isExternal && ['pr_merged', 'external_contribution'].includes(a.eventType)) externalRepos.add(a.repository);
    if (a.eventType === 'pr_merged' && a.isExternal) externalMerged++;
  }
  stats.totalCommits = c('commit');
  stats.totalPullRequests = c('pr_opened');
  stats.mergedPullRequests = c('pr_merged');
  stats.externalMergedPullRequests = externalMerged;
  stats.totalReviews = c('pr_review');
  stats.totalIssues = c('issue_opened');
  stats.closedIssues = c('issue_closed');
  contributions = stats.calendar.reduce((s, d) => s + d.count, 0) || acts.length;
  stats.totalContributions = contributions;
  const s = computeStreaks(stats.calendar);
  stats.currentStreak = s.current; stats.longestStreak = Math.max(s.longest, stats.longestStreak || 0);
  stats.consistency = s.consistency;
  stats.nightActivities = night; stats.earlyBirdActivities = early; stats.weekendActivities = weekend;
  stats.externalRepoCount = externalRepos.size;
  stats.activeDays = stats.calendar.filter((d) => d.count > 0).length;
  stats.bestDay = stats.calendar.reduce((m, d) => Math.max(m, d.count), 0);
  stats.languageCount = (stats.languageStats || []).length;
  const top = await Repository.findOne({ userId, isFork: false }).sort({ stars: -1 }).lean();
  stats.topRepoStars = top?.stars || 0;
  stats.weeklyPoints = Math.round(weekly); stats.monthlyPoints = Math.round(monthly); stats.previousWeekPoints = Math.round(prevWeek);
  stats.breakdown = breakdown;
  await stats.save();
  await User.updateOne({ _id: userId }, { $set: { totalScore: Math.round(total) } });
  await recomputeRanks();
  await evaluateAchievements(userId);
  return { total, breakdown };
}

/** Assigns currentRank to every user by total score. */
export async function recomputeRanks() {
  const users = await User.find({}, { totalScore: 1 }).sort({ totalScore: -1, _id: 1 }).lean();
  const ops = users.map((u, i) => ({ updateOne: { filter: { _id: u._id }, update: { $set: { currentRank: i + 1 } } } }));
  if (ops.length) await User.bulkWrite(ops);
}
