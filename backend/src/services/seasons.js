import { GitHubActivity } from '../models/GitHubActivity.js';
import { User } from '../models/User.js';
import { cached } from '../utils/cache.js';

// A season is one calendar quarter. Season 1 is 2026 Q1, so the numbering is stable and needs no database rows.
const FIRST_YEAR = 2026;
const DAY = 86400000;

export const seasonKeyFor = (date = new Date()) => `${date.getUTCFullYear()}-Q${Math.floor(date.getUTCMonth() / 3) + 1}`;
export const isValidSeasonKey = (key) => /^\d{4}-Q[1-4]$/.test(key) && Number(key.slice(0, 4)) >= FIRST_YEAR;

export function seasonInfo(key = seasonKeyFor()) {
  const y = Number(key.slice(0, 4)); const q = Number(key.slice(6));
  const start = new Date(Date.UTC(y, (q - 1) * 3, 1));
  const end = new Date(Date.UTC(y, q * 3, 1)); // exclusive
  const number = (y - FIRST_YEAR) * 4 + q;
  return { key, number, name: `Season ${number}`, start, end: new Date(end - 1), endExclusive: end };
}

export function pastSeasonKeys(now = new Date()) {
  const out = []; const cur = seasonKeyFor(now);
  for (let y = FIRST_YEAR; y <= now.getUTCFullYear(); y++) for (let q = 1; q <= 4; q++) {
    const k = `${y}-Q${q}`; if (k < cur) out.push(k);
  }
  return out.reverse();
}

export async function seasonTop(key, limit = 3) {
  const s = seasonInfo(key);
  const rows = await GitHubActivity.aggregate([
    { $match: { activityDate: { $gte: s.start, $lt: s.endExclusive }, pointsAwarded: { $gt: 0 }, eventType: { $ne: 'star_received' } } },
    { $group: { _id: '$userId', points: { $sum: '$pointsAwarded' } } },
    { $sort: { points: -1, _id: 1 } }, { $limit: limit * 4 },
  ]);
  const users = await User.find({ _id: { $in: rows.map((r) => r._id) }, isPublic: true }).lean();
  const um = new Map(users.map((u) => [String(u._id), u]));
  return rows.filter((r) => um.has(String(r._id))).slice(0, limit).map((r, i) => {
    const u = um.get(String(r._id));
    return { rank: i + 1, username: u.githubUsername, name: u.name || u.githubUsername, avatar: u.avatar, points: Math.round(r.points) };
  });
}

export const seasonsOverview = () => cached('lb:seasons', 300_000, async () => {
  const now = new Date(); const cur = seasonInfo(seasonKeyFor(now));
  const past = [];
  for (const k of pastSeasonKeys(now).slice(0, 6)) {
    const top = await seasonTop(k, 3);
    if (top.length) { const s = seasonInfo(k); past.push({ key: k, name: s.name, start: s.start, end: s.end, top }); }
  }
  return {
    current: { key: cur.key, name: cur.name, start: cur.start, end: cur.end, daysLeft: Math.max(0, Math.ceil((cur.endExclusive - now) / DAY)), top: await seasonTop(cur.key, 3) },
    past,
  };
});
