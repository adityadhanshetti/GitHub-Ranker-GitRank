import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreActivities } from './engine.js';
import { getScoringConfig } from '../../config/scoring.js';

const cfg = getScoringConfig();
const act = (o) => ({ _id: o.id || Math.random().toString(), githubEventId: o.ev || Math.random().toString(), activityDate: '2026-01-05T10:00:00Z', metadata: {}, ...o });

test('duplicates are ignored', () => {
  const r = scoreActivities([act({ id: 'a', ev: 'x', eventType: 'pr_opened' }), act({ id: 'b', ev: 'x', eventType: 'pr_opened' })], cfg);
  assert.equal(r.total, cfg.weights.pr_opened);
});
test('bots earn nothing', () => {
  const r = scoreActivities([act({ eventType: 'pr_merged', isExternal: true, metadata: { actor: 'dependabot[bot]' } })], cfg);
  assert.equal(r.total, 0);
});
test('commit daily cap applies', () => {
  const r = scoreActivities([act({ eventType: 'commit', repository: 'a/b', metadata: { count: 100 } })], cfg);
  assert.equal(r.total, cfg.dailyCaps.commit * cfg.weights.commit);
});
test('own-repo merges are reduced', () => {
  const own = scoreActivities([act({ eventType: 'pr_merged', isExternal: false })], cfg).total;
  const ext = scoreActivities([act({ eventType: 'pr_merged', isExternal: true })], cfg).total;
  assert.ok(own < ext);
});
test('trivial commits are filtered', () => {
  const r = scoreActivities([act({ eventType: 'commit', repository: 'a/b', metadata: { count: 1, message: 'wip' } })], cfg);
  assert.equal(r.total, 0);
});
