#!/usr/bin/env node
/**
 * score.mjs — PRIVATE grader for task 03-extraction. Never copy into run dirs.
 *
 * Usage:
 *   node scoring/score.mjs <run-dir> [--key <path-to-answer-key.json>]
 *
 * <run-dir> must contain output/events.json and output/summary.csv produced
 * by the model. Default key: ./answer-key.json next to this script.
 *
 * Scoring (precision score, 0-100):
 *   events exactness ....... 70   (per-event field weights: timestamp .30,
 *                                  message .30, stack .25, service .05,
 *                                  level .05, source_line .05; matched by id;
 *                                  spurious events penalize 1.0 each)
 *   summary.csv ............ 20   (byte-exact = 20; else 2 for exact header +
 *                                  18 * matched-rows/23 by (metric,service,level))
 *   dedup/malformed counts . 10   (5 for duplicates_removed, 5 for malformed_skipped)
 *
 * Exit codes: 0 = score computed (any value); 2 = missing/unparseable output.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

// ----------------------------------------------------------------- arguments
const args = process.argv.slice(2);
let runDir = null;
let keyPath = join(HERE, 'answer-key.json');
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--key') { keyPath = resolve(args[++i] ?? ''); continue; }
  if (runDir === null) runDir = resolve(args[i]);
}
if (!runDir) {
  console.error('usage: node score.mjs <run-dir> [--key <answer-key.json>]');
  process.exit(2);
}

function abort(msg) {
  console.error(`SCORE ABORT (exit 2): ${msg}`);
  process.exit(2);
}

// ----------------------------------------------------------------- load key
let key;
try {
  key = JSON.parse(readFileSync(keyPath, 'utf8'));
} catch (e) {
  abort(`cannot load answer key ${keyPath}: ${e.message}`);
}
if (!Array.isArray(key.events) || typeof key.expected_csv !== 'string') {
  abort('answer key malformed (need events[] and expected_csv)');
}

// -------------------------------------------------------------- load output
const eventsPath = join(runDir, 'output', 'events.json');
const csvPath = join(runDir, 'output', 'summary.csv');
if (!existsSync(eventsPath)) abort(`missing ${eventsPath}`);
if (!existsSync(csvPath)) abort(`missing ${csvPath}`);

let modelEvents;
try {
  const parsed = JSON.parse(readFileSync(eventsPath, 'utf8'));
  if (!Array.isArray(parsed)) abort('output/events.json top-level value is not an array');
  modelEvents = parsed;
} catch (e) {
  if (String(e.message).startsWith('SCORE ABORT')) throw e;
  abort(`output/events.json is not parseable JSON: ${e.message}`);
}

let modelCsvRaw;
try {
  modelCsvRaw = readFileSync(csvPath, 'utf8');
} catch (e) {
  abort(`output/summary.csv not readable: ${e.message}`);
}

// ------------------------------------------------------------------ helpers
const trunc = (s, n = 110) => {
  const t = String(s).replace(/\n/g, '\\n');
  return t.length > n ? `${t.slice(0, n)}… (${t.length} chars)` : t;
};
const show = (v) => (v === null ? 'null' : typeof v === 'string' ? `"${trunc(v)}"` : trunc(JSON.stringify(v) ?? String(v)));

const report = [];
const note = (s) => report.push(s);

// ============================================================== EVENTS (70) ==
const W = { timestamp: 0.30, message: 0.30, stack: 0.25, service: 0.05, level: 0.05, source_line: 0.05 };
const FIELD_ORDER = ['timestamp', 'message', 'stack', 'service', 'level', 'source_line'];

// group model events by id
const byId = new Map();
let malformedEntries = 0;
for (const ev of modelEvents) {
  if (typeof ev !== 'object' || ev === null || Array.isArray(ev) || !Number.isInteger(ev.id)) {
    malformedEntries++;
    continue;
  }
  if (!byId.has(ev.id)) byId.set(ev.id, []);
  byId.get(ev.id).push(ev);
}
if (malformedEntries) note(`[events] ${malformedEntries} array entr${malformedEntries === 1 ? 'y is not a' : 'ies are not'} valid objects with integer ids (treated as spurious)`);

let earned = 0;
let exact = 0, partial = 0, missing = 0;
const diffs = [];

for (const exp of key.events) {
  const candidates = byId.get(exp.id) || [];
  const got = candidates.shift(); // leaves any duplicate-id extras in the list (counted as spurious below)
  if (!got) {
    missing++;
    diffs.push(`MISSING   id=${exp.id} (${exp.service}/${exp.level}) expected ${exp.timestamp} "${trunc(exp.message, 60)}"`);
    continue;
  }
  let ev = 0;
  const fieldDiffs = [];
  for (const f of FIELD_ORDER) {
    const a = exp[f];
    const b = got[f];
    const same = (a === b) || (f === 'stack' && a === null && b === null);
    if (same) { ev += W[f]; continue; }
    if (f === 'stack' && typeof a === 'string' && typeof b === 'string') {
      const al = a.split('\n'), bl = b.split('\n');
      let li = 0;
      while (li < Math.min(al.length, bl.length) && al[li] === bl[li]) li++;
      fieldDiffs.push(`stack: ${al.length} expected line(s), ${bl.length} got; first difference at stack line ${li + 1}: expected "${trunc(al[li] ?? '<absent>', 70)}" got "${trunc(bl[li] ?? '<absent>', 70)}"`);
    } else {
      fieldDiffs.push(`${f}: expected ${show(a)} got ${show(b)}`);
    }
  }
  earned += ev;
  if (fieldDiffs.length === 0) exact++;
  else {
    partial++;
    diffs.push(`MISMATCH  id=${exp.id} (line ${exp.source_line}, ${exp.service}/${exp.level}) earned ${ev.toFixed(2)}/1.00\n            - ${fieldDiffs.join('\n            - ')}`);
  }
}

// spurious: model ids not in key, duplicate-id extras (leftover after shift), malformed entries
let spurious = malformedEntries;
const spuriousLines = [];
const expectedIds = new Set(key.events.map((e) => e.id));
for (const [id, list] of byId) {
  if (!expectedIds.has(id)) {
    spurious += list.length;
    for (const e of list) spuriousLines.push(`SPURIOUS  id=${id} (not the line number of any first-occurrence event) — ${e.service ?? '?'}/${e.level ?? '?'} "${trunc(e.message ?? '', 60)}"`);
  } else if (list.length > 0) {
    spurious += list.length;
    spuriousLines.push(`SPURIOUS  id=${id} appears ${list.length + 1}x in events.json (ids must be unique)`);
  }
}

const earnedNet = Math.max(0, earned - spurious);
const eventsScore = key.events.length ? 70 * earnedNet / key.events.length : 0;

// ================================================================= CSV (20) ==
const normalizeCsv = (s) => {
  let out = s;
  const hadBom = out.startsWith('\uFEFF');
  if (hadBom) out = out.slice(1);
  const hadCrlf = out.includes('\r\n');
  out = out.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return { text: out, hadBom, hadCrlf };
};
const norm = normalizeCsv(modelCsvRaw);
if (norm.hadBom) note('[csv] model CSV had a UTF-8 BOM (stripped for grading)');
if (norm.hadCrlf) note('[csv] model CSV used CRLF line endings (normalized to LF for grading)');

const parseCsvRows = (text) => {
  const lines = text.replace(/\n$/, '').split('\n');
  const header = lines.shift();
  const map = new Map();
  for (const line of lines) {
    const parts = line.split(',');
    if (parts.length === 4) map.set(parts.slice(0, 3).join('|'), parts[3]);
  }
  return { header, rows: lines, map };
};
const expCsv = parseCsvRows(key.expected_csv);
const gotCsv = parseCsvRows(norm.text);

let csvScore = 0;
const csvDiffs = [];
if (norm.text === key.expected_csv) {
  csvScore = 20;
} else {
  const headerOk = gotCsv.header === 'metric,service,level,count';
  csvScore += headerOk ? 2 : 0;
  if (!headerOk) csvDiffs.push(`header: expected "metric,service,level,count" got "${trunc(gotCsv.header ?? '', 60)}"`);
  // positional row match: PROMPT.md fixes the exact row order
  let matched = 0;
  for (let i = 0; i < expCsv.rows.length; i++) {
    const want = expCsv.rows[i];
    const got = gotCsv.rows[i];
    if (got === want) { matched++; continue; }
    csvDiffs.push(`row ${i + 2}: expected "${want}" got ${got === undefined ? '<missing>' : `"${got}"`}`);
  }
  if (gotCsv.rows.length > expCsv.rows.length) {
    for (let i = expCsv.rows.length; i < gotCsv.rows.length; i++) {
      csvDiffs.push(`row ${i + 2}: unexpected extra row "${trunc(gotCsv.rows[i], 60)}"`);
    }
  }
  csvScore += 18 * matched / expCsv.rows.length;
}

// ============================================================= COUNTS (10) ==
const gotDup = gotCsv.map.get('duplicates_removed|ALL|ALL');
const gotMal = gotCsv.map.get('malformed_skipped|ALL|ALL');
const dupOk = gotDup === String(key.duplicates_removed);
const malOk = gotMal === String(key.malformed_skipped);
const countsScore = (dupOk ? 5 : 0) + (malOk ? 5 : 0);

// ------------------------------------------------------------------- report
console.log('=== task 03-extraction — private precision grading ===');
console.log(`run dir:   ${runDir}`);
console.log(`key:       ${keyPath} (log sha256 ${key.log.sha256.slice(0, 12)}…, ${key.event_count} expected events)`);
console.log(`model:     ${modelEvents.length} event objects in events.json`);
console.log('');
if (report.length) { console.log(report.join('\n')); console.log(''); }

console.log(`--- events (${key.events.length} expected) ---`);
console.log(`exact matches: ${exact}, partial: ${partial}, missing: ${missing}, spurious: ${spurious}`);
const MAX_DIFF_LINES = 30;
if (diffs.length || spuriousLines.length) {
  const all = [...diffs, ...spuriousLines];
  console.log(all.slice(0, MAX_DIFF_LINES).join('\n'));
  if (all.length > MAX_DIFF_LINES) console.log(`... and ${all.length - MAX_DIFF_LINES} more event diff(s)`);
} else {
  console.log('no event diffs — perfect event extraction');
}
console.log('');

console.log('--- summary.csv ---');
if (csvScore === 20) {
  console.log('byte-exact match with expected CSV');
} else if (csvDiffs.length === 0) {
  console.log(`content matches (header+rows) but file is not byte-exact (trailing newline / whitespace / row-order issues)`);
} else {
  console.log(csvDiffs.slice(0, MAX_DIFF_LINES).join('\n'));
  if (csvDiffs.length > MAX_DIFF_LINES) console.log(`... and ${csvDiffs.length - MAX_DIFF_LINES} more CSV diff(s)`);
}
console.log('');

console.log('--- dedup / malformed counts ---');
console.log(`duplicates_removed: expected ${key.duplicates_removed}, got ${gotDup ?? '<row missing>'}  ${dupOk ? 'OK' : 'WRONG'}`);
console.log(`malformed_skipped:  expected ${key.malformed_skipped}, got ${gotMal ?? '<row missing>'}  ${malOk ? 'OK' : 'WRONG'}`);
console.log('');

const total = eventsScore + csvScore + countsScore;
const f1 = (x) => x.toFixed(1);
console.log('=== SCORE ===');
console.log(`events exactness:      ${f1(eventsScore)} / 70`);
console.log(`summary.csv:           ${f1(csvScore)} / 20`);
console.log(`dedup/malformed:       ${f1(countsScore)} / 10`);
console.log(`TOTAL PRECISION SCORE: ${f1(total)} / 100`);
process.exit(0);
