import { User } from '../models/User.js';
import { normalizeCountry, normalizeInterests, normalizeLanguages } from './normalize.js';
import { logger } from './logger.js';
import { invalidate } from './cache.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// One-off cleanup for rows saved before normalisation existed. Safe to run on every start.
export async function normalizeExistingUsers() {
  const ops = [];
  for await (const u of User.find({}, { country: 1, languages: 1, interests: 1 }).lean()) {
    const set = {};
    const c = normalizeCountry(u.country); if (c !== (u.country || '')) set.country = c;
    const l = normalizeLanguages(u.languages); if (!same(l, u.languages || [])) set.languages = l;
    const i = normalizeInterests(u.interests); if (!same(i, u.interests || [])) set.interests = i;
    if (Object.keys(set).length) ops.push({ updateOne: { filter: { _id: u._id }, update: { $set: set } } });
  }
  if (ops.length) { await User.bulkWrite(ops); invalidate(); logger.info(`Normalised country/language fields on ${ops.length} users`); }
}
