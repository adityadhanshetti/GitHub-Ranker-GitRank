import { z } from 'zod';
import { checkIn, checkInStatus } from '../services/checkin.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const checkinBody = z.object({ restore: z.boolean().optional() }).strict();
export const status = asyncHandler(async (req, res) => res.json(await checkInStatus(req.user._id)));
export const perform = asyncHandler(async (req, res) => res.json(await checkIn(req.user._id, { restore: req.body.restore })));
