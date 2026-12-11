import { env } from './env.js';

// All values are configurable. Override via SCORING_OVERRIDES (JSON) or the admin endpoint.
const defaults = {
  weights: {
    commit: 2,
    pr_opened: 5,
    pr_merged: 10,
    pr_review: 4,
    issue_opened: 2,
    issue_closed: 3,
    repo_created: 5,
    star_received: 1,
    external_contribution: 5,
  },
  // Max number of events of one type that score per UTC day.
  dailyCaps: {
    commit: 15,
    pr_opened: 8,
    pr_merged: 8,
    pr_review: 12,
    issue_opened: 6,
    issue_closed: 8,
    repo_created: 3,
    external_contribution: 6,
  },
  dailyPointsCap: 150, // hard ceiling per day across all capped types
  starsPerRepoCap: 200, // diminishing return guard against star farming
  ownRepoPrMergedMultiplier: 0.5, // merging into your own repo is worth less than merging elsewhere
  minCommitChangedLines: 3, // commits below this (when known) are not meaningful
  trivialMessages: ['update', 'wip', 'fix', 'test', '.', 'asdf', 'commit', 'changes', 'minor', 'tmp'],
  maxIdenticalCommitMessagesPerDay: 2,
};

function merge(base, over) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over || {})) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...base[k], ...v } : v;
  }
  return out;
}

let current = defaults;
if (env.scoringOverrides) {
  try { current = merge(defaults, JSON.parse(env.scoringOverrides)); } catch { /* ignore bad JSON */ }
}

export const getScoringConfig = () => current;
export const setScoringConfig = (over) => { current = merge(current, over); return current; };
export const EVENT_TYPES = Object.keys(defaults.weights);
