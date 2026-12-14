import { pathToFileURL } from 'node:url';
import { User } from '../models/User.js';
import { UserStats } from '../models/UserStats.js';
import { Repository } from '../models/Repository.js';
import { GitHubActivity } from '../models/GitHubActivity.js';
import { CheckIn } from '../models/CheckIn.js';
import { recomputeUser } from '../services/scoring/recompute.js';
import { ensureAchievements } from '../services/achievements/index.js';
import { dailySnapshot } from '../jobs/index.js';
import { dayKey } from './dates.js';

// Deterministic PRNG so the seed is reproducible.
let s = 20260101;
const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const PEOPLE = [
  ['Mira Okafor', 'Nigeria', ['TypeScript', 'Rust']], ['Jonas Lindqvist', 'Sweden', ['Go', 'Rust']], ['Priya Raman', 'India', ['Python', 'TypeScript']],
  ['Tomás Herrera', 'Spain', ['JavaScript', 'TypeScript']], ['Hana Sato', 'Japan', ['Rust', 'C++']], ['Lukas Weber', 'Germany', ['Java', 'Kotlin']],
  ['Aisha Rahman', 'Bangladesh', ['Python', 'Go']], ['Diego Alvarez', 'Mexico', ['JavaScript', 'Ruby']], ['Chloé Martin', 'France', ['TypeScript', 'Elixir']],
  ['Ravi Patel', 'India', ['Java', 'Python']], ['Elena Petrova', 'Bulgaria', ['C++', 'Python']], ['Noah Fischer', 'Switzerland', ['Rust', 'Go']],
  ['Zainab Yusuf', 'Nigeria', ['JavaScript', 'PHP']], ['Kenji Tanaka', 'Japan', ['Swift', 'TypeScript']], ['Sofia Costa', 'Brazil', ['Python', 'JavaScript']],
  ['Omar Haddad', 'Jordan', ['Go', 'Python']], ['Freya Nilsen', 'Norway', ['Kotlin', 'Java']], ['Mateusz Kowalski', 'Poland', ['C#', 'TypeScript']],
  ['Ananya Iyer', 'India', ['Python', 'Julia']], ['Liam O’Connor', 'Ireland', ['TypeScript', 'Go']], ['Yuki Nakamura', 'Japan', ['Ruby', 'JavaScript']],
  ['Isabela Rocha', 'Brazil', ['Dart', 'TypeScript']], ['Ethan Brooks', 'United States', ['Rust', 'Python']], ['Amara Diallo', 'Senegal', ['JavaScript', 'Python']],
  ['Viktor Novak', 'Czechia', ['C', 'Rust']], ['Grace Kim', 'South Korea', ['TypeScript', 'Swift']], ['Mohammed Ali', 'Egypt', ['Python', 'JavaScript']],
  ['Ingrid Larsen', 'Denmark', ['Elixir', 'Go']], ['Carlos Mendes', 'Portugal', ['Java', 'JavaScript']], ['Nina Volkova', 'Serbia', ['Python', 'C++']],
  ['Arjun Mehta', 'India', ['TypeScript', 'Python']], ['Leila Haddad', 'Morocco', ['PHP', 'JavaScript']], ['Oscar Lindgren', 'Sweden', ['Rust', 'TypeScript']],
  ['Maya Cohen', 'Israel', ['Go', 'Python']], ['Pedro Santos', 'Brazil', ['Kotlin', 'Java']], ['Tara Singh', 'Canada', ['Python', 'TypeScript']],
  ['Felix Braun', 'Austria', ['C#', 'Rust']], ['Lina Zhang', 'China', ['Python', 'C++']], ['Sam Whitaker', 'United Kingdom', ['TypeScript', 'JavaScript']],
  ['Dana Ortiz', 'Colombia', ['JavaScript', 'Ruby']], ['Ibrahim Sule', 'Nigeria', ['Go', 'Python']], ['Katja Muller', 'Germany', ['Java', 'Scala']],
];
const REPO_WORDS = ['atlas', 'forge', 'relay', 'ledger', 'harbor', 'beacon', 'quill', 'lattice', 'kiln', 'orbit', 'tether', 'sieve', 'prism', 'ferry', 'mortar'];
const EXTERNAL = ['vercel/next.js', 'facebook/react', 'rust-lang/rust', 'golang/go', 'django/django', 'tailwindlabs/tailwindcss', 'microsoft/vscode', 'denoland/deno', 'vitejs/vite', 'kubernetes/kubernetes'];
const slug = (n) => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').replace(/[^a-z0-9]+/g, '-');

export async function seed({ force = false } = {}) {
  if (!force && (await User.countDocuments({ isDemo: true })) > 0) return;
  await ensureAchievements();
  const now = Date.now();
  for (const [i, [name, country, langs]] of PEOPLE.entries()) {
    const username = slug(name);
    const skill = 0.25 + rnd() * 0.75 * (1 - i / (PEOPLE.length * 1.6)) + (i < 6 ? 0.3 : 0); // earlier entries trend stronger
    const user = await User.create({
      clerkId: `demo_${username}`, githubId: String(900000 + i), githubUsername: username, name, avatar: `https://api.dicebear.com/9.x/notionists-neutral/svg?seed=${username}&backgroundColor=e5e5e5`,
      bio: pick(['Building developer tools.', 'Open source maintainer, occasional speaker.', 'Backend engineer who likes small, sharp libraries.', 'Compilers, databases and coffee.', 'Writes code in the open.', 'Shipping and reviewing, mostly in that order.']),
      location: `${pick(['Lagos', 'Berlin', 'Tokyo', 'Bengaluru', 'Lisbon', 'Toronto', 'Seoul', 'Warsaw', 'Nairobi'])}, ${country}`, country, languages: langs, interests: ['Open source', pick(['Web', 'Systems', 'Data', 'Mobile', 'DevOps'])],
      portfolio: '', onboarded: true, isDemo: true, role: i === 0 ? 'admin' : 'user', createdAt: new Date(now - int(30, 300) * 864e5),
    });
    const repos = [];
    const nRepos = int(3, 14);
    for (let k = 0; k < nRepos; k++) {
      const rn = `${pick(REPO_WORDS)}-${pick(['cli', 'kit', 'db', 'ui', 'sdk', 'api', 'core'])}-${k}`;
      const stars = Math.floor(Math.pow(rnd(), 3) * 900 * skill);
      repos.push({ userId: user._id, githubRepositoryId: `${user._id}-${k}`, name: rn, fullName: `${username}/${rn}`, description: pick(['Small, fast and well tested', 'A tidy take on a familiar problem', 'Zero-dependency utilities', 'Experiments in the open']), language: pick(langs), stars, forks: Math.floor(stars / 6), url: `https://github.com/${username}/${rn}`, createdAtGithub: new Date(now - int(20, 360) * 864e5), updatedAt: new Date(now - int(0, 60) * 864e5) });
    }
    await Repository.insertMany(repos);

    const acts = []; const calendar = [];
    const streakBias = rnd() < 0.3;
    for (let d = 364; d >= 0; d--) {
      const date = new Date(now - d * 864e5);
      const weekend = [0, 6].includes(date.getUTCDay());
      const p = Math.min(0.97, (weekend ? 0.25 : 0.62) * (0.5 + skill) + (streakBias && d < 40 ? 0.35 : 0));
      let count = 0;
      if (rnd() < p) {
        const day = dayKey(date); const stamp = (h = int(8, 22)) => { const t = new Date(`${day}T${String(h).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}:00Z`); return t > now ? new Date(now - int(1, 8) * 3600e3) : t; };
        const dayRepos = [...repos].sort(() => rnd() - 0.5).slice(0, int(1, 3));
        for (const repo of dayRepos) { const c = int(1, Math.round(2 + skill * 9)); count += c;
          acts.push({ userId: user._id, githubEventId: `commit:${repo.fullName}:${day}`, eventType: 'commit', repository: repo.fullName, description: `${c} commits to ${repo.fullName}`, activityDate: stamp(), metadata: { count: c } });
        }
        if (rnd() < 0.3 * skill + 0.1) {
          const ext = rnd() < 0.45; const repo = ext ? pick(EXTERNAL) : pick(repos).fullName; const id = `${day}-${k_()}`;
          acts.push({ userId: user._id, githubEventId: `pr:${id}`, eventType: 'pr_opened', repository: repo, description: `Opened PR: ${pick(['Fix flaky test', 'Add caching layer', 'Improve error messages', 'Refactor parser', 'Handle empty input'])}`, activityDate: stamp(), isExternal: ext, metadata: { number: int(1, 3000) } });
          count++;
          if (rnd() < 0.7) {
            acts.push({ userId: user._id, githubEventId: `prm:${id}`, eventType: 'pr_merged', repository: repo, description: `Merged PR #${int(1, 3000)} in ${repo}`, activityDate: stamp(), isExternal: ext, metadata: {} }); count++;
            if (ext) acts.push({ userId: user._id, githubEventId: `ext:${id}`, eventType: 'external_contribution', repository: repo, description: `Contributed to ${repo}`, activityDate: stamp(), isExternal: true, metadata: {} });
          }
        }
        if (rnd() < 0.25 * skill + 0.05) for (let k = 0; k < int(1, 3); k++) { acts.push({ userId: user._id, githubEventId: `rev:${day}:${k}:${k_()}`, eventType: 'pr_review', repository: pick(EXTERNAL), description: `Reviewed PR #${int(1, 3000)}`, activityDate: stamp(rnd() < 0.08 ? int(0, 4) : int(9, 20)), metadata: {} }); count++; }
        if (rnd() < 0.12) { const id = `${day}-${k_()}`; acts.push({ userId: user._id, githubEventId: `iss:${id}`, eventType: 'issue_opened', repository: pick(repos).fullName, description: 'Opened an issue', activityDate: stamp(), metadata: {} }); count++;
          if (rnd() < 0.6) acts.push({ userId: user._id, githubEventId: `issc:${id}`, eventType: 'issue_closed', repository: pick(repos).fullName, description: 'Closed an issue', activityDate: stamp(), metadata: {} }); }
      }
      calendar.push({ date: dayKey(date), count });
    }
    for (const r of repos) {
      acts.push({ userId: user._id, githubEventId: `repo:${r.githubRepositoryId}`, eventType: 'repo_created', repository: r.fullName, description: `Created repository ${r.name}`, activityDate: r.createdAtGithub, metadata: {}, url: r.url });
      if (r.stars) acts.push({ userId: user._id, githubEventId: `stars:${r.githubRepositoryId}`, eventType: 'star_received', repository: r.fullName, description: `${r.name} has ${r.stars} stars`, activityDate: r.updatedAt, metadata: { count: r.stars }, url: r.url });
    }
    await GitHubActivity.insertMany(acts);
    const bytes = (n) => Math.round(rnd() * n);
    await UserStats.create({ userId: user._id, calendar, followers: Math.floor(skill * rnd() * 800), totalRepositories: nRepos, totalStars: repos.reduce((x, r) => x + r.stars, 0), languageStats: [...new Set([...langs, pick(['Shell', 'HTML', 'CSS'])])].map((n, idx) => ({ name: n, bytes: bytes(400000) / (idx + 1) + 20000 })), lastSyncedAt: new Date() });
    // Daily check-ins: most users have a live streak that ended yesterday, so today's check-in is still open.
    if (rnd() < 0.7) {
      const L = int(1, Math.round(4 + skill * 40)); const yesterday = now - 864e5;
      await CheckIn.insertMany(Array.from({ length: L }, (_, k) => ({ userId: user._id, day: dayKey(new Date(yesterday - k * 864e5)) })));
      await UserStats.updateOne({ userId: user._id }, { $set: { visitStreak: L, visitLongest: L + int(0, 20), visitTotal: L + int(0, 90), visitLastDay: dayKey(new Date(yesterday)) } });
    }
    await recomputeUser(user._id);
  }
  // Ranks were provisional while users were being inserted one by one, so redo the ranking badges against final ranks.
  const { Achievement } = await import('../models/Achievement.js');
  const { UserAchievement } = await import('../models/UserAchievement.js');
  const { evaluateAchievements } = await import('../services/achievements/index.js');
  const rankBadges = await Achievement.find({ category: 'ranking' }, { _id: 1 }).lean();
  await UserAchievement.deleteMany({ achievementId: { $in: rankBadges.map((b) => b._id) } });
  for (const u of await User.find({}, { _id: 1 }).lean()) await evaluateAchievements(u._id);
  await backfillHistory();
  // Build a snapshot, then nudge ranks so movement arrows have data.
  await dailySnapshot();
  const users = await User.find({}).lean();
  await User.bulkWrite(users.map((u) => ({ updateOne: { filter: { _id: u._id }, update: { $set: { rankSnapshot: Math.max(1, u.currentRank + int(-4, 4)) } } } })));
  console.log(`Seeded ${PEOPLE.length} demo developers`);
}
// Rebuilds 60 days of score/rank history from stored activity points so profile charts have real shape.
async function backfillHistory() {
  const { ScoreHistory } = await import('../models/ScoreHistory.js');
  const acts = await GitHubActivity.find({}, { userId: 1, activityDate: 1, pointsAwarded: 1 }).lean();
  const DAYS = 60; const byUser = new Map();
  for (const a of acts) {
    const age = Math.floor((Date.now() - a.activityDate) / 864e5);
    const m = byUser.get(String(a.userId)) || new Array(400).fill(0);
    m[Math.min(399, age)] += a.pointsAwarded; byUser.set(String(a.userId), m);
  }
  const ids = [...byUser.keys()];
  const rows = [];
  for (let d = DAYS; d >= 1; d--) {
    const scores = ids.map((id) => [id, byUser.get(id).slice(d).reduce((x, y) => x + y, 0)]).sort((a, b) => b[1] - a[1]);
    scores.forEach(([id, score], i) => rows.push({ userId: id, period: 'daily', day: dayKey(new Date(Date.now() - d * 864e5)), score: Math.round(score), rank: i + 1, recordedAt: new Date(Date.now() - d * 864e5) }));
  }
  await ScoreHistory.insertMany(rows);
}
let counter = 0;
function k_() { return (counter++).toString(36); }

// `npm run seed` seeds the database in MONGODB_URI (demo data is tagged isDemo and can be removed).
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { connectDB, disconnectDB } = await import('../config/db.js');
  await connectDB();
  await seed({ force: true });
  await disconnectDB();
}
