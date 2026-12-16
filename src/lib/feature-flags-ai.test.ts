import test from 'node:test';
import assert from 'node:assert/strict';
import { aiToolsForEnv } from './feature-flags';

// Dec 15 2026: AI Smart was approved for production (Nov 15) but this gate kept
// it preview-only, so onit.dynastyweb.co answered 404 with the flag on.
test('AI Smart serves on Vercel preview and production', () => {
  assert.equal(aiToolsForEnv('preview'), true);
  assert.equal(aiToolsForEnv('production'), true);
});

test('AI Smart stays off for local dev and an unset or unknown env', () => {
  assert.equal(aiToolsForEnv('development'), false);
  assert.equal(aiToolsForEnv(undefined), false);
  assert.equal(aiToolsForEnv(''), false);
  assert.equal(aiToolsForEnv('Production'), false);
});
