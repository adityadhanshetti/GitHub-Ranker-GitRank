import { clerkClient } from '@clerk/express';
import { env } from '../../config/env.js';
import { User } from '../../models/User.js';
import { Repository } from '../../models/Repository.js';
import { GitHubActivity } from '../../models/GitHubActivity.js';
import { UserStats } from '../../models/UserStats.js';
import { createGithubClient } from './client.js';
import { CONTRIBUTIONS_QUERY } from './queries.js';
import { recomputeUser } from '../scoring/recompute.js';
import { ApiError } from '../../utils/ApiError.js';
import { logger } from '../../utils/logger.js';
import { invalidate } from '../../utils/cache.js';

const running = new Set();
const isBot = (l = '') => /\[bot\]$/i.test(l);

// The user's OAuth token lives in Clerk. We fetch it per sync and never persist or expose it.
async function getUserToken(user) {
  if (!env.clerkSecretKey || user.isDemo) return env.githubToken || null;
  try {
    const res = await clerkClient.users.getUserOauthAccessToken(user.clerkId, 'github');
    const list = res.data ?? res;
    return list?.[0]?.token || env.githubToken || null;
  } catch (e) {
    logger.warn('Could not read Clerk OAuth token, using server token', e.message);
    return env.githubToken || null;
  }
}

async function syncProfileAndRepos(gh, user, stats) {
  const profile = await gh.get(`/users/${user.githubUsername}`);
  stats.followers = profile.followers || 0;
  user.githubId = String(profile.id);
  if (!user.avatar) user.avatar = profile.avatar_url;
  if (!user.name) user.name = profile.name || profile.login;
  if (!user.bio && profile.bio) user.bio = profile.bio.slice(0, 280);
  if (!user.location && profile.location) user.location = profile.location.slice(0, 80);

  const repos = await gh.paginate(`/users/${user.githubUsername}/repos`, { type: 'owner', sort: 'updated' }, 5);
  const own = repos.filter((r) => !r.private);
  if (own.length) {
    await Repository.bulkWrite(own.map((r) => ({
      updateOne: {
        filter: { userId: user._id, githubRepositoryId: String(r.id) },
        update: { $set: {
          name: r.name, fullName: r.full_name, description: r.description, language: r.language,
          stars: r.stargazers_count, forks: r.forks_count, isPrivate: r.private, isFork: r.fork,
          url: r.html_url, createdAtGithub: r.created_at, updatedAt: r.updated_at,
        } },
        upsert: true,
      },
    })));
  }
  const originals = own.filter((r) => !r.fork);
  stats.totalRepositories = originals.length;
  stats.totalStars = originals.reduce((s, r) => s + r.stargazers_count, 0);

  const langBytes = {};
  for (const r of originals.slice(0, 15)) {
    try {
      const l = await gh.get(`/repos/${r.full_name}/languages`);
      for (const [k, v] of Object.entries(l)) langBytes[k] = (langBytes[k] || 0) + v;
    } catch { /* skip */ }
  }
  stats.languageStats = Object.entries(langBytes).map(([name, bytes]) => ({ name, bytes })).sort((a, b) => b.bytes - a.bytes).slice(0, 12);
  if (!user.languages?.length) user.languages = stats.languageStats.slice(0, 5).map((l) => l.name);

  const ops = [];
  for (const r of originals) {
    ops.push({ eventId: `repo:${r.id}`, eventType: 'repo_created', repository: r.full_name, description: `Created repository ${r.name}`, url: r.html_url, date: r.created_at, metadata: {} });
    if (r.stargazers_count > 0) {
      ops.push({ eventId: `stars:${r.id}`, eventType: 'star_received', repository: r.full_name, description: `${r.name} has ${r.stargazers_count} stars`, url: r.html_url, date: r.pushed_at || r.updated_at, metadata: { count: r.stargazers_count } });
    }
  }
  return ops;
}

// Primary path: GraphQL contributionsCollection (needs a token).
async function fetchViaGraphQL(gh, user, from, to) {
  const data = await gh.graphql(CONTRIBUTIONS_QUERY, { login: user.githubUsername, from: from.toISOString(), to: to.toISOString() });
  const c = data?.user?.contributionsCollection;
  if (!c) throw new ApiError(404, 'GitHub user not found');
  const me = user.githubUsername.toLowerCase();
  const ops = [];
  const calendar = c.contributionCalendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));

  for (const repoC of c.commitContributionsByRepository) {
    if (repoC.repository.isFork) continue;
    const external = repoC.repository.owner.login.toLowerCase() !== me;
    for (const n of repoC.contributions.nodes) {
      const day = n.occurredAt.slice(0, 10);
      ops.push({ eventId: `commit:${repoC.repository.nameWithOwner}:${day}`, eventType: 'commit', repository: repoC.repository.nameWithOwner, description: `${n.commitCount} commit${n.commitCount > 1 ? 's' : ''} to ${repoC.repository.nameWithOwner}`, date: n.occurredAt, isExternal: external, metadata: { count: n.commitCount } });
    }
  }
  for (const { pullRequest: pr } of c.pullRequestContributions.nodes) {
    if (isBot(pr.author?.login)) continue;
    const full = pr.repository.nameWithOwner;
    const external = pr.repository.owner.login.toLowerCase() !== me;
    ops.push({ eventId: `pr:${pr.id}`, eventType: 'pr_opened', repository: full, description: `Opened PR #${pr.number}: ${pr.title}`, url: pr.url, date: pr.createdAt, isExternal: external, metadata: { number: pr.number, actor: pr.author?.login } });
    if (pr.merged && pr.mergedAt) {
      ops.push({ eventId: `prm:${pr.id}`, eventType: 'pr_merged', repository: full, description: `Merged PR #${pr.number}: ${pr.title}`, url: pr.url, date: pr.mergedAt, isExternal: external, metadata: { number: pr.number, actor: pr.author?.login } });
      if (external) ops.push({ eventId: `ext:${pr.id}`, eventType: 'external_contribution', repository: full, description: `Contributed to ${full}`, url: pr.url, date: pr.mergedAt, isExternal: true, metadata: { number: pr.number, actor: pr.author?.login } });
    }
  }
  for (const n of c.pullRequestReviewContributions.nodes) {
    const rv = n.pullRequestReview; const pr = rv.pullRequest;
    if (pr.author?.login?.toLowerCase() === me) continue; // reviewing your own PR does not count
    ops.push({ eventId: `rev:${rv.id}`, eventType: 'pr_review', repository: pr.repository.nameWithOwner, description: `Reviewed PR #${pr.number} in ${pr.repository.nameWithOwner}`, url: rv.url, date: n.occurredAt, isExternal: pr.repository.owner.login.toLowerCase() !== me, metadata: { number: pr.number } });
  }
  for (const { issue } of c.issueContributions.nodes) {
    if (isBot(issue.author?.login)) continue;
    const full = issue.repository.nameWithOwner;
    ops.push({ eventId: `iss:${issue.id}`, eventType: 'issue_opened', repository: full, description: `Opened issue #${issue.number}: ${issue.title}`, url: issue.url, date: issue.createdAt, metadata: { number: issue.number } });
    if (issue.closedAt) ops.push({ eventId: `issc:${issue.id}`, eventType: 'issue_closed', repository: full, description: `Closed issue #${issue.number}`, url: issue.url, date: issue.closedAt, metadata: { number: issue.number } });
  }
  return { ops, calendar, restricted: c.restrictedContributionsCount || 0 };
}

// Fallback when no token exists: REST search for PRs/issues and public push events for commits.
async function fetchViaRest(gh, user) {
  const u = user.githubUsername;
  const me = u.toLowerCase();
  const ops = [];
  const calMap = {};
  const repoOf = (url) => url.replace('https://api.github.com/repos/', '');
  const prs = await gh.paginate('/search/issues', { q: `author:${u} type:pr` }, 2, (d) => d.items);
  for (const p of prs) {
    if (isBot(p.user?.login)) continue;
    const full = repoOf(p.repository_url);
    const external = full.split('/')[0].toLowerCase() !== me;
    ops.push({ eventId: `pr:${p.node_id}`, eventType: 'pr_opened', repository: full, description: `Opened PR #${p.number}: ${p.title}`, url: p.html_url, date: p.created_at, isExternal: external, metadata: { number: p.number } });
    if (p.pull_request?.merged_at) {
      ops.push({ eventId: `prm:${p.node_id}`, eventType: 'pr_merged', repository: full, description: `Merged PR #${p.number}: ${p.title}`, url: p.html_url, date: p.pull_request.merged_at, isExternal: external, metadata: { number: p.number } });
      if (external) ops.push({ eventId: `ext:${p.node_id}`, eventType: 'external_contribution', repository: full, description: `Contributed to ${full}`, url: p.html_url, date: p.pull_request.merged_at, isExternal: true, metadata: {} });
    }
  }
  const issues = await gh.paginate('/search/issues', { q: `author:${u} type:issue` }, 2, (d) => d.items);
  for (const i of issues) {
    const full = repoOf(i.repository_url);
    ops.push({ eventId: `iss:${i.node_id}`, eventType: 'issue_opened', repository: full, description: `Opened issue #${i.number}: ${i.title}`, url: i.html_url, date: i.created_at, metadata: {} });
    if (i.closed_at) ops.push({ eventId: `issc:${i.node_id}`, eventType: 'issue_closed', repository: full, description: `Closed issue #${i.number}`, url: i.html_url, date: i.closed_at, metadata: {} });
  }
  const events = await gh.paginate(`/users/${u}/events/public`, {}, 3);
  for (const e of events) {
    const day = e.created_at.slice(0, 10);
    calMap[day] = (calMap[day] || 0) + 1;
    if (e.type === 'PushEvent') {
      const commits = (e.payload.commits || []).filter((c) => c.distinct && c.author?.name);
      for (const c of commits) {
        ops.push({ eventId: `c:${c.sha}`, eventType: 'commit', repository: e.repo.name, description: c.message.split('\n')[0].slice(0, 120), date: e.created_at, isExternal: e.repo.name.split('/')[0].toLowerCase() !== me, metadata: { count: 1, message: c.message.split('\n')[0], isMerge: /^merge /i.test(c.message) } });
      }
    }
    if (e.type === 'PullRequestReviewEvent') {
      ops.push({ eventId: `rev:${e.id}`, eventType: 'pr_review', repository: e.repo.name, description: `Reviewed PR #${e.payload.pull_request?.number} in ${e.repo.name}`, date: e.created_at, metadata: {} });
    }
  }
  const calendar = Object.entries(calMap).map(([date, count]) => ({ date, count }));
  return { ops, calendar, restricted: 0 };
}

export async function syncUser(userId) {
  const key = String(userId);
  if (running.has(key)) throw new ApiError(409, 'A sync is already running for this account');
  running.add(key);
  const user = await User.findById(userId);
  if (!user) { running.delete(key); throw new ApiError(404, 'User not found'); }
  let stats = await UserStats.findOne({ userId }) || new UserStats({ userId });
  stats.syncStatus = 'syncing'; stats.syncError = undefined;
  await stats.save();

  try {
    const token = await getUserToken(user);
    const gh = createGithubClient(token);
    const baseOps = await syncProfileAndRepos(gh, user, stats);
    const to = new Date();
    const from = new Date(to.getTime() - 364 * 86400000);

    let result;
    try {
      if (!gh.hasToken) throw new Error('no-token');
      result = await fetchViaGraphQL(gh, user, from, to);
    } catch (e) {
      logger.info(`GraphQL unavailable for ${user.githubUsername} (${e.message}), using REST fallback`);
      result = await fetchViaRest(gh, user);
      stats.privateDataLimited = true;
    }
    if (gh.hasToken && !stats.privateDataLimited) stats.privateDataLimited = result.restricted > 0;
    stats.calendar = result.calendar;

    const all = [...baseOps, ...result.ops].filter((o) => o.date && !Number.isNaN(new Date(o.date).getTime()));
    if (all.length) {
      await GitHubActivity.bulkWrite(all.map((o) => ({
        updateOne: {
          filter: { userId: user._id, githubEventId: o.eventId },
          update: {
            $set: { eventType: o.eventType, repository: o.repository, description: o.description, url: o.url, activityDate: new Date(o.date), isExternal: Boolean(o.isExternal), metadata: o.metadata },
            $setOnInsert: { pointsAwarded: 0 },
          },
          upsert: true,
        },
      })), { ordered: false });
    }
    stats.lastSyncedAt = new Date();
    stats.syncStatus = 'idle';
    await stats.save();
    await user.save();
    await recomputeUser(user._id);
    invalidate('lb:'); invalidate('dev:');
    return { activities: all.length, limited: stats.privateDataLimited };
  } catch (err) {
    stats.syncStatus = 'error';
    const status = err.response?.status;
    stats.syncError = status === 404 ? 'GitHub user not found' : status === 403 || status === 429 ? 'GitHub rate limit reached, will retry later' : err.message;
    await stats.save();
    throw err instanceof ApiError ? err : new ApiError(status === 404 ? 404 : 502, stats.syncError);
  } finally {
    running.delete(key);
  }
}
