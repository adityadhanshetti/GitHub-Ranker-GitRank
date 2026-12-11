import { clerkMiddleware, getAuth, clerkClient } from '@clerk/express';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { UserStats } from '../models/UserStats.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const clerk = env.clerkSecretKey ? clerkMiddleware() : (req, res, next) => next();

async function upsertFromClerk(clerkId) {
  let user = await User.findOne({ clerkId });
  if (user) return user;
  const cu = await clerkClient.users.getUser(clerkId);
  const gh = cu.externalAccounts?.find((a) => /github/.test(a.provider));
  if (!gh?.username) throw new ApiError(403, 'Connect a GitHub account to use GitRank');
  const username = gh.username.toLowerCase();
  user = await User.findOneAndUpdate(
    { githubUsername: username },
    { $set: { clerkId, githubId: gh.providerUserId || gh.externalId }, $setOnInsert: { name: [cu.firstName, cu.lastName].filter(Boolean).join(' ') || gh.username, avatar: cu.imageUrl || gh.imageUrl, email: cu.primaryEmailAddress?.emailAddress, githubUsername: username } },
    { upsert: true, new: true },
  );
  await UserStats.updateOne({ userId: user._id }, { $setOnInsert: { userId: user._id } }, { upsert: true });
  return user;
}

// Resolves req.user. In development without Clerk keys, an `x-demo-user` header selects a seeded user.
export const requireAuth = asyncHandler(async (req, res, next) => {
  if (env.demoAuth) {
    const name = String(req.headers['x-demo-user'] || '').toLowerCase();
    if (!name) throw new ApiError(401, 'Authentication required');
    const user = await User.findOne({ githubUsername: name });
    if (!user) throw new ApiError(401, 'Unknown demo user');
    req.user = user;
    return next();
  }
  const { userId } = getAuth(req);
  if (!userId) throw new ApiError(401, 'Authentication required');
  req.user = await upsertFromClerk(userId);
  next();
});

// Optional auth: attaches req.user when a valid session exists, never fails.
export const optionalAuth = asyncHandler(async (req, res, next) => {
  try {
    if (env.demoAuth) {
      const name = String(req.headers['x-demo-user'] || '').toLowerCase();
      if (name) req.user = await User.findOne({ githubUsername: name });
    } else if (getAuth(req).userId) {
      req.user = await upsertFromClerk(getAuth(req).userId);
    }
  } catch { /* anonymous */ }
  next();
});

export const requireRole = (role) => (req, res, next) =>
  req.user?.role === role ? next() : next(new ApiError(403, 'Insufficient permissions'));
