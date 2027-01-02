import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '..');
const files = [
  'assets/app.js',
  'assets/planner.js',
  'assets/models.js',
  'assets/sync.js',
  'assets/ids.js',
  'assets/plans.js',
  'assets/gaps.js',
  'assets/evidence.js',
  'assets/route-edit.js',
  'assets/day-time.js',
  'assets/trip-export.js',
  'assets/sessions.js',
  'assets/route-plan.js',
  'assets/ai-timeout.js',
  'relay/server.mjs',
  'relay/guard.mjs',
];

for (const file of files) {
  test(`node --check ${file}`, () => {
    assert.doesNotThrow(() => {
      execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'pipe' });
    });
  });
}
