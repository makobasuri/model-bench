#!/usr/bin/env node
// report.mjs — regenerate the results tables from recorded data.
//
// Sources:
//   results/runs.jsonl            timing, tokens, exit status (consolidated on main)
//   results/<task>/<label>/scorecard.md   scores — read from the working tree if
//                                 present, otherwise from the run/* branch that
//                                 carries them (no checkout needed; legacy fallback
//                                 — scorecards now ship on main under results/).
//
// Usage:
//   node runner/report.mjs [--task 01|02|03|04|05]
//
// Output is Markdown on stdout; redirect to a file if you want to keep it.

import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TASKS = { '01': '01-landing-page', '02': '02-debugging', '03': '03-extraction', '04': '04-reasoning', '05': '05-reasoning-hard' };
const MAX = { '01-landing-page': 30, '02-debugging': 100, '03-extraction': 100, '04-reasoning': 100, '05-reasoning-hard': 100 };

const args = process.argv.slice(2);
let taskFilter = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--task') {
    const t = args[++i];
    if (!TASKS[t]) { console.error(`Unknown task: ${t} (use 01, 02, 03, 04, or 05)`); process.exit(1); }
    taskFilter = TASKS[t];
  } else { console.error(`Unknown argument: ${args[i]}`); process.exit(1); }
}

function git(...a) {
  return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

// ---- load runs -------------------------------------------------------------
const logPath = path.join(ROOT, 'results', 'runs.jsonl');
if (!existsSync(logPath)) { console.error('No results/runs.jsonl found.'); process.exit(1); }
const runs = readFileSync(logPath, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));

// ---- index scorecards across run branches (legacy fallback) ------------------
// path -> ref. Working-tree files win over branch copies.
const scorecardRef = new Map();
let refs = [];
try {
  refs = git('for-each-ref', '--format=%(refname:short)',
    'refs/heads/run/*', 'refs/remotes/*/run/*').split('\n').filter(Boolean);
} catch { /* not a git repo or no run branches: working tree only */ }
// Prefer local heads over remote-tracking copies of the same branch name.
const local = new Set(refs.filter(r => !r.includes('/')));
refs = refs.filter(r => !r.includes('/') || !local.has(r.split('/').slice(1).join('/')));
for (const ref of refs) {
  let files;
  try { files = git('ls-tree', '-r', '--name-only', ref).split('\n'); } catch { continue; }
  for (const f of files) {
    if (/^results\/[^/]+\/[^/]+\/scorecard\.md$/.test(f) && !scorecardRef.has(f)) scorecardRef.set(f, ref);
  }
}

function readScorecard(task, label) {
  const rel = `results/${task}/${label}/scorecard.md`;
  const abs = path.join(ROOT, rel);
  if (existsSync(abs)) return readFileSync(abs, 'utf8');
  const ref = scorecardRef.get(rel);
  if (!ref) return null;
  try { return git('show', `${ref}:${rel}`); } catch { return null; }
}

function scoreOf(task, label) {
  const card = readScorecard(task, label);
  if (card === null) return '—';            // no scorecard committed yet
  const m = card.match(/\*\*Total:\s*(≈|~)?\s*([\d.]+)\s*\/\s*(\d+)/);
  if (!m) return 'DNF';                     // experiment record, no scored total
  return `${m[1] ?? ''}${m[2]}/${m[3]}`;
}

// ---- render ----------------------------------------------------------------
const fmtWall = ms => `${(ms / 1000).toFixed(1)}s`;
const fmtTok = n => (n ?? 0).toLocaleString('en-US');
const statusOf = r => r.timedOut ? 'timeout' : (r.exitCode ? `exit ${r.exitCode}` : 'ok');

const out = [];
out.push('# Model Bench — results report');
out.push('');
out.push(`Generated from results/runs.jsonl (${runs.length} runs) + per-run scorecards.`);
out.push('Wall times are as recorded by the runner (they include any host sleep;');
out.push('see scorecards/FINDINGS.md for corrections). "—" = unscored, "DNF" = no deliverable.');
out.push('');

const taskKeys = Object.values(TASKS).filter(t => !taskFilter || t === taskFilter);
for (const task of taskKeys) {
  const rows = runs.filter(r => r.task === task).sort((a, b) => a.durationMs - b.durationMs);
  if (!rows.length) continue;
  out.push(`## Task ${task} (max ${MAX[task]})`);
  out.push('');
  out.push('| Label | Model | Score | Wall | Out+Reas tokens | Status |');
  out.push('|---|---|---|---|---|---|');
  for (const r of rows) {
    out.push(`| ${r.label} | ${r.model} | ${scoreOf(task, r.label)} | ${fmtWall(r.durationMs)} | ${fmtTok((r.tokensOut ?? 0) + (r.tokensReas ?? 0))} | ${statusOf(r)} |`);
  }
  out.push('');
}

// Per-model totals across all their runs (suite + experiments).
out.push('## Token totals per model (all runs)');
out.push('');
out.push('| Model | Runs | Out+Reas tokens |');
out.push('|---|---|---|');
const byModel = new Map();
for (const r of runs) {
  const e = byModel.get(r.model) ?? { n: 0, tok: 0 };
  e.n++; e.tok += (r.tokensOut ?? 0) + (r.tokensReas ?? 0);
  byModel.set(r.model, e);
}
for (const [model, e] of [...byModel.entries()].sort((a, b) => b[1].tok - a[1].tok)) {
  out.push(`| ${model} | ${e.n} | ${fmtTok(e.tok)} |`);
}
out.push('');

console.log(out.join('\n'));
