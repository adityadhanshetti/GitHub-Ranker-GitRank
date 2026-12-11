import { getScoringConfig } from '../../config/scoring.js';
import { dayKey } from '../../utils/dates.js';

const isBot = (login = '') => /\[bot\]$|-bot$/i.test(login);

/**
 * Pure scoring function. Takes stored activities and returns, for each activity id,
 * the points it earns, plus a per-type breakdown. No I/O, so it is easy to test.
 *
 * Rules applied:
 *  - duplicate github event ids are ignored (first one wins)
 *  - bot-authored activity scores 0
 *  - commit batches: merge/empty/trivial commits are filtered out before counting
 *  - per-type daily caps and an overall daily points cap
 *  - star points use a per-repo cap and are exempt from daily caps (stars arrive passively)
 *  - merged PRs into your own repository earn a reduced multiplier
 */
export function scoreActivities(activities, config = getScoringConfig()) {
  const { weights, dailyCaps, dailyPointsCap } = config;
  const seen = new Set();
  const perDayType = new Map();
  const perDayTotal = new Map();
  const perDayMessages = new Map();
  const awards = new Map(); // id -> points
  const breakdown = {};
  const add = (type, n, pts) => {
    const b = (breakdown[type] ||= { count: 0, points: 0, capped: 0 });
    b.count += n; b.points += pts;
  };

  const sorted = [...activities].sort((a, b) => new Date(a.activityDate) - new Date(b.activityDate));

  for (const a of sorted) {
    const id = String(a._id ?? a.githubEventId);
    if (seen.has(a.githubEventId)) { awards.set(id, 0); continue; }
    seen.add(a.githubEventId);
    const md = a.metadata || {};
    if (isBot(md.actor)) { awards.set(id, 0); continue; }
    const type = a.eventType;
    const w = weights[type] ?? 0;
    const day = dayKey(a.activityDate);

    if (type === 'star_received') {
      const n = Math.min(md.count || 1, config.starsPerRepoCap);
      const pts = n * w;
      awards.set(id, pts); add(type, n, pts);
      continue;
    }

    // Units = how many scoreable things this record represents (commit records are per repo/day batches).
    let units = type === 'commit' ? Math.max(1, md.count || 1) : 1;
    if (type === 'commit') {
      const lines = md.changedLines;
      if (lines != null && lines < config.minCommitChangedLines) units = 0;
      if (md.isMerge) units = 0;
      if (md.message) {
        const m = md.message.trim().toLowerCase();
        if (config.trivialMessages.includes(m)) units = 0;
        const key = `${day}|${a.repository}|${m}`;
        const c = (perDayMessages.get(key) || 0) + 1;
        perDayMessages.set(key, c);
        if (c > config.maxIdenticalCommitMessagesPerDay) units = 0;
      }
    }

    const typeKey = `${day}|${type}`;
    const usedType = perDayType.get(typeKey) || 0;
    const cap = dailyCaps[type] ?? Infinity;
    const allowedUnits = Math.max(0, Math.min(units, cap - usedType));
    let pts = allowedUnits * w;
    if (type === 'pr_merged' && !a.isExternal) pts *= config.ownRepoPrMergedMultiplier;

    const usedDay = perDayTotal.get(day) || 0;
    const room = Math.max(0, dailyPointsCap - usedDay);
    const final = Math.min(pts, room);

    perDayType.set(typeKey, usedType + allowedUnits);
    perDayTotal.set(day, usedDay + final);
    awards.set(id, Math.round(final * 100) / 100);
    add(type, allowedUnits, final);
    const b = breakdown[type]; b.capped += units - allowedUnits + (pts > final ? 1 : 0);
  }

  const total = Object.values(breakdown).reduce((s, b) => s + b.points, 0);
  for (const b of Object.values(breakdown)) b.points = Math.round(b.points * 100) / 100;
  return { awards, breakdown, total: Math.round(total * 100) / 100 };
}

export const describeRules = (config = getScoringConfig()) => ({
  weights: config.weights,
  dailyCaps: config.dailyCaps,
  dailyPointsCap: config.dailyPointsCap,
  ownRepoPrMergedMultiplier: config.ownRepoPrMergedMultiplier,
  notes: [
    'Each GitHub event is stored once and scored once.',
    'Bot activity, merge commits and trivial or empty commits score nothing.',
    'Per-type daily caps and an overall daily cap limit commit spamming.',
    'Merged PRs to repositories you do not own earn an extra external contribution bonus.',
    'Merged PRs to your own repositories earn a reduced amount.',
  ],
});
