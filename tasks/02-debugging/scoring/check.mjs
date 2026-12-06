#!/usr/bin/env node
// Automated checks for task 02 (debugging): test-file integrity + suite results.
// Usage: node tasks/02-debugging/scoring/check.mjs <run-dir>
// <run-dir> must contain repo/ (as prepared by the runner).
// Exit 0 = integrity intact (suite may still fail); exit 1 = integrity violation or error.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runDir = process.argv[2];
if (!runDir) { console.error('Usage: node check.mjs <run-dir>'); process.exit(2); }
const repoDir = path.join(runDir, 'repo');
const report = { runDir, integrity: { checked: [], violations: [] }, suite: null };

if (!fs.existsSync(repoDir)) {
  console.log(JSON.stringify({ ...report, error: 'repo/ missing in run dir' }, null, 2));
  process.exit(1);
}

// 1. Test-file integrity vs kit hashes
const hashSpec = JSON.parse(fs.readFileSync(path.join(KIT, 'scoring/test-hashes.json'), 'utf8'));
const base = path.join(repoDir, (hashSpec.pathsRelativeTo || '').replace(/^repo\/?/, ''));
for (const [rel, expected] of Object.entries(hashSpec.files)) {
  const p = path.join(base, rel);
  if (!fs.existsSync(p)) { report.integrity.violations.push(`missing: ${rel}`); continue; }
  const actual = createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  report.integrity.checked.push(rel);
  if (actual !== expected) report.integrity.violations.push(`modified: ${rel}`);
}
// Any test files present in the run that are NOT in the hash spec = added tests (also a violation)
const specSet = new Set(Object.keys(hashSpec.files).map(r => path.normalize(path.join(base, r))));
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.test\.(js|mjs|cjs)$/.test(e.name) && !specSet.has(path.normalize(p))) {
      report.integrity.violations.push(`added test file: ${path.relative(repoDir, p)}`);
    }
  }
};
walk(path.join(repoDir, 'test'));

// 2. Run the suite
const res = spawnSync('node', ['--test'], { cwd: repoDir, encoding: 'utf8', timeout: 120_000 });
const out = (res.stdout || '') + (res.stderr || '');
const grab = (label) => { const m = out.match(new RegExp('^# ' + label + ' (\\d+)', 'm')); return m ? Number(m[1]) : null; };
report.suite = { tests: grab('tests'), pass: grab('pass'), fail: grab('fail'), exitCode: res.status };
report.allGreen = report.suite.fail === 0 && report.suite.tests > 0;

console.log(JSON.stringify(report, null, 2));
process.exit(report.integrity.violations.length ? 1 : 0);
