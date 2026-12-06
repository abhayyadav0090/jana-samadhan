import test from 'node:test';
import assert from 'node:assert/strict';
import { computePriority, scoreMatch } from '../src/services/matching.js';
import { computeSlaDueAt, shouldCommunityReopen } from '../src/services/governance.js';

delete process.env.GEMINI_API_KEY; // force the keyword fallback
const { analyseProblem } = await import('../src/services/ai.js');

test('priority thresholds', () => {
  assert.equal(computePriority(5, 5).priority, 'High');
  assert.equal(computePriority(3, 3).priority, 'Medium');
  assert.equal(computePriority(1, 2).priority, 'Low');
});

test('matching: overlap scores, no overlap is zero, best fit ranks higher', () => {
  const tags = ['water resources', 'chemical engineering', 'public health'];
  const strong = scoreMatch(tags, ['water resources', 'chemical engineering']);
  const weak = scoreMatch(tags, ['public health']);
  assert.ok(strong > weak && weak > 0);
  assert.equal(scoreMatch(tags, ['agriculture']), 0);
  assert.ok(scoreMatch(tags, ['water resources'], true) > scoreMatch(tags, ['water resources'], false));
});

test('fallback analysis classifies and rates urgency', async () => {
  const r = await analyseProblem({
    title: 'Flood warning sirens not working',
    description: 'The river embankment flood warning system failed and hundreds of families in the village are in danger.',
    district: 'Ranchi',
  });
  assert.equal(r.source, 'fallback');
  assert.equal(r.category, 'Disaster Management - Early Warning');
  assert.ok(r.urgency >= 4 && r.impact >= 3);
  assert.ok(r.expertiseTags.length > 0);
});

test('governance SLA deadlines and community override', () => {
  const base = new Date('2026-01-01T00:00:00Z');
  const highDue = computeSlaDueAt('High', base);
  const lowDue = computeSlaDueAt('Low', base);
  assert.equal((highDue - base) / 36e5, 48);
  assert.equal((lowDue - base) / 36e5, 168);

  assert.equal(shouldCommunityReopen('rejected', 4, 5), false);
  assert.equal(shouldCommunityReopen('rejected', 5, 5), true);
  assert.equal(shouldCommunityReopen('verified', 10, 5), false);
});
