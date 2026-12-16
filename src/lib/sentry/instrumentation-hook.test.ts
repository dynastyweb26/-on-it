// Next 14 loads src/instrumentation.ts only with experimental.instrumentationHook.
// Without it Sentry's server and middleware init never ran: 0 events in 90 days
// (Dec 15 2026). Remove this test only when Next is upgraded to 15+.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('next.config turns on the instrumentation hook on Next 14', () => {
  const pkg = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
  const nextMajor = Number(String(pkg.dependencies.next).replace(/[^\d.]/g, '').split('.')[0]);
  if (nextMajor >= 15) return;
  const config = readFileSync(new URL('../../../next.config.mjs', import.meta.url), 'utf8');
  assert.match(config, /experimental:\s*\{[^}]*instrumentationHook:\s*true/);
});
