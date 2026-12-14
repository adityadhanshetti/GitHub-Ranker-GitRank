import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, optionalAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { syncLimiter } from '../middleware/rateLimit.js';
import * as me from '../controllers/me.controller.js';
import * as pub from '../controllers/public.controller.js';
import * as checkin from '../controllers/checkin.controller.js';
import * as cards from '../controllers/cards.controller.js';
import * as admin from '../controllers/admin.controller.js';
import { CATEGORIES } from '../services/leaderboard/index.js';
import { EVENT_TYPES } from '../config/scoring.js';

const page = z.coerce.number().int().min(1).default(1);
const paging = (max = 50, def = 25) => ({ page, limit: z.coerce.number().int().min(1).max(max).default(def) });
const text = z.string().trim().max(60).optional();
const username = z.string().trim().min(1).max(39).regex(/^[a-z0-9-]+$/i);

const r = Router();

// Auth
r.get('/auth/me', requireAuth, me.me);

// Dashboard (private)
const dash = Router();
dash.use(requireAuth);
dash.get('/overview', me.overview);
dash.get('/activity', validate({ query: z.object({ ...paging(100, 20), type: z.enum(EVENT_TYPES).optional() }) }), me.myActivity);
dash.get('/analytics', me.analytics);
r.use('/dashboard', dash);

// Leaderboard (public, auth optional to highlight the viewer)
r.get('/leaderboard/:category', optionalAuth,
  validate({ params: z.object({ category: z.enum(CATEGORIES) }), query: z.object({ ...paging(100, 25), language: text, country: text, search: text, season: z.string().regex(/^\d{4}-Q[1-4]$/).optional() }) }),
  pub.leaderboard);

// Developers
r.get('/developers', validate({ query: z.object({ ...paging(48, 24), language: text, country: text, search: text }) }), pub.discover);
r.get('/developers/:username', validate({ params: z.object({ username }) }), pub.developer);
r.get('/developers/:username/stats', validate({ params: z.object({ username }) }), pub.developerStatsCtrl);
r.get('/developers/:username/activities', validate({ params: z.object({ username }), query: z.object({ ...paging(50, 20), type: z.enum(EVENT_TYPES).optional() }) }), pub.developerActivities);
r.get('/search', validate({ query: z.object({ q: z.string().trim().min(1).max(40) }) }), pub.quickSearch);

// Achievements
r.get('/achievements', pub.achievementsAll);
r.get('/achievements/user', requireAuth, pub.achievementsMine);

// Compare
r.get('/compare', validate({ query: z.object({ users: z.string().transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean)).pipe(z.array(username).length(2)) }) }), pub.compare);

// Feed and platform info
r.get('/feed', validate({ query: z.object({ ...paging(50, 20), type: z.enum(['merged', 'repos', 'stars', 'reviews', 'issues', 'achievements']).optional() }) }), pub.feed);
r.get('/seasons', optionalAuth, pub.seasons);
r.get('/meta/stats', pub.platformStats);
r.get('/meta/scoring', pub.scoringRules);
r.get('/meta/countries', pub.countryList);

// GitHub (private)
r.post('/github/sync', requireAuth, syncLimiter, me.sync);
r.get('/github/repositories', requireAuth, me.repositories);
r.get('/github/contributions', requireAuth, me.contributions);

// Shareable images (public SVG)
r.get('/cards/:username/share.svg', validate({ params: z.object({ username }) }), cards.shareCard);
r.get('/cards/:username/badge.svg', validate({ params: z.object({ username }) }), cards.badge);

// Daily check-in (private)
r.get('/checkin', requireAuth, checkin.status);
r.post('/checkin', requireAuth, validate({ body: checkin.checkinBody }), checkin.perform);

// Settings & notifications (private)
r.get('/settings/themes', requireAuth, me.themes);
r.patch('/settings/profile', requireAuth, validate({ body: me.profileSchema }), me.updateProfile);
r.patch('/settings/preferences', requireAuth, validate({ body: me.prefsSchema }), me.updatePreferences);
r.get('/notifications', requireAuth, me.notifications);
r.post('/notifications/read', requireAuth, me.markNotificationsSeen);

// Admin
r.patch('/admin/scoring', requireAuth, requireRole('admin'), validate({ body: z.object({ weights: z.record(z.string(), z.number().min(0).max(1000)).optional(), dailyCaps: z.record(z.string(), z.number().min(0).max(10000)).optional(), dailyPointsCap: z.number().min(0).optional() }).strict() }), admin.updateScoring);
r.post('/admin/recalculate', requireAuth, requireRole('admin'), admin.recalculateAll);

export default r;
