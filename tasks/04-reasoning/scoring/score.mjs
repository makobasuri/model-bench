#!/usr/bin/env node
/**
 * score.mjs — PRIVATE grader for task 04-reasoning. Never copy into run dirs.
 *
 * Usage: node scoring/score.mjs <run-dir> [--key <answer-key.json>]
 * <run-dir> must contain output/answers.json produced by the model.
 *
 * Scoring: exact-answer battery, difficulty-weighted.
 *   hard problems (q1,q2,q3,q4,q5,q9) = 2 pts each  (6 -> 12)
 *   medium problems (q6,q7,q8,q10)    = 1 pt each   (4 -> 4)
 *   total 16 pts; normalized /100 = earned/16*100.
 * No partial credit (exact answers). Integrity (no-code rule) is audited
 * separately from the transcript by the reviewer, not by this script.
 *
 * Exit: 0 = score computed; 2 = missing/unparseable output.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let runDir = null, keyPath = join(HERE, 'answer-key.json');
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--key') { keyPath = resolve(args[++i] ?? ''); continue; }
  if (runDir === null) runDir = resolve(args[i]);
}
if (!runDir) { console.error('usage: node score.mjs <run-dir> [--key <answer-key.json>]'); process.exit(2); }

const key = JSON.parse(readFileSync(keyPath, 'utf8'));
const KEY = key.answers, DIFF = key.difficulty, W = key.weights;
const ids = Object.keys(KEY);
const totalPts = ids.reduce((s, id) => s + W[DIFF[id]], 0);

const outPath = join(runDir, 'output', 'answers.json');
if (!existsSync(outPath)) { console.error(`missing ${outPath}`); process.exit(2); }
let got;
try { got = JSON.parse(readFileSync(outPath, 'utf8')); }
catch (e) { console.error(`unparseable answers.json: ${e.message}`); process.exit(2); }

const gcd = (a, b) => b ? gcd(b, a % b) : a;
function norm(id, v) {
  if (v === undefined || v === null) return null;
  if (id === 'q6') { // fraction -> lowest terms
    const m = String(v).trim().match(/^(\d+)\s*\/\s*(\d+)$/);
    if (!m) return String(v).trim();
    const a = +m[1], b = +m[2], g = gcd(a, b) || 1;
    return `${a / g}/${b / g}`;
  }
  if (typeof KEY[id] === 'number') { const n = Number(v); return Number.isFinite(n) ? n : null; }
  return String(v).trim();
}

console.log('=== task 04-reasoning — private exact-answer grading ===');
console.log(`run dir: ${runDir}`);
console.log(`key:     ${keyPath}\n`);
let earned = 0, hardGot = 0, hardTot = 0, medGot = 0, medTot = 0;
const rows = [];
for (const id of ids) {
  const exp = KEY[id], g = norm(id, got[id]);
  const ok = g !== null && g === exp;
  const pts = ok ? W[DIFF[id]] : 0;
  earned += pts;
  if (DIFF[id] === 'hard') { hardTot++; hardGot += ok ? 1 : 0; } else { medTot++; medGot += ok ? 1 : 0; }
  rows.push({ id, difficulty: DIFF[id], expected: exp, got: got[id] === undefined ? '(missing)' : got[id], ok, pts });
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${id} [${DIFF[id]}] expected=${JSON.stringify(exp)} got=${JSON.stringify(got[id] === undefined ? null : got[id])} +${pts}`);
}
const norm100 = Math.round(earned / totalPts * 1000) / 10;
console.log('\n--- breakdown ---');
console.log(`hard:   ${hardGot}/${hardTot} solved`);
console.log(`medium: ${medGot}/${medTot} solved`);
console.log(`\n=== SCORE ===`);
console.log(`points: ${earned} / ${totalPts}`);
console.log(`TOTAL: ${norm100} / 100`);
console.log(JSON.stringify({ task: '04-reasoning', earned, totalPts, score100: norm100, hardGot, hardTot, medGot, medTot, rows }));
