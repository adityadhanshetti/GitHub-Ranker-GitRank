import { User } from '../models/User.js';
import { setScoringConfig, getScoringConfig } from '../config/scoring.js';
import { recomputeUser } from '../services/scoring/recompute.js';
import { invalidate } from '../utils/cache.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const updateScoring = asyncHandler(async (req, res) => {
  setScoringConfig(req.body);
  res.json(getScoringConfig());
});
export const recalculateAll = asyncHandler(async (req, res) => {
  const users = await User.find({}, { _id: 1 }).lean();
  for (const u of users) await recomputeUser(u._id);
  invalidate();
  res.json({ recalculated: users.length });
});
