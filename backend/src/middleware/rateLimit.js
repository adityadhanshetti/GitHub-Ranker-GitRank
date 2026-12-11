import rateLimit from 'express-rate-limit';

const base = { standardHeaders: true, legacyHeaders: false, message: { error: { message: 'Too many requests, slow down' } } };
export const apiLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 600 });
export const syncLimiter = rateLimit({ ...base, windowMs: 60 * 60 * 1000, limit: 6, keyGenerator: (req) => String(req.user?._id || req.ip), validate: { keyGeneratorIpFallback: false } });
