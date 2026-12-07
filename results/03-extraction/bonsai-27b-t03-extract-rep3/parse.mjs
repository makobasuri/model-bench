#!/usr/bin/env node
/**
 * parse.mjs — deterministic parser for input/server.log.
 * Produces output/events.json + output/summary.csv per PROMPT.md.
 * Prints a classification report to stdout for diffing against expected lists.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const LOG_PATH = join(HERE, 'input', 'server.log');
const OUT_DIR = join(HERE, 'output');

// ---------------------------------------------------------------- input
const raw = readFileSync(LOG_PATH, 'utf8');
if (raw.includes('\r')) {
  console.error('FATAL: input contains CR characters — aborting');
  process.exit(1);
}
const lines = raw.split('\n');
if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop(); // drop final empty from trailing \n
const totalLines = lines.length;
console.log(`total lines: ${totalLines}`);

// ---------------------------------------------------------------- helpers
const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const SERVICE_SET = new Set(SERVICES);
const LEVEL_SET = new Set(LEVELS);
const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{3})?([+-]\d{2}:\d{2}|Z)$/;
const SYSLOG_RE = /^([A-Z][a-z]{2}) (\d{1,2}) (\d{2}):(\d{2}):(\d{2})$/;
const EPOCH_RE = /^\d{10}$/;
const ENTRY_RE = /^(\S+) (\S+) \[(\S+)\] (.+)$/;
const WS_ONLY_RE = /^\s+$/;

function daysInMonth(y, m0) {
  return new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();
}

// returns { utcMs, ms } or null if not a real calendar/clock value
function parseTimestamp(ts) {
  let m;
  if ((m = ISO_RE.exec(ts)) !== null) {
    const [, y, mo, d, h, mi, s, frac, off] = m;
    const Y = +y, M = +mo, D = +d, H = +h, Mi = +mi, S = +s;
    if (M < 1 || M > 12) return null;
    if (D < 1 || D > daysInMonth(Y, M - 1)) return null;
    if (H > 23 || Mi > 59 || S > 59) return null;
    const ms = frac ? +frac.slice(1) : 0;
    let offMs = 0;
    if (off !== 'Z') {
      const sign = off[0] === '-' ? -1 : 1;
      const oh = +off.slice(1, 3), om = +off.slice(4, 6);
      if (oh > 23 || om > 59) return null;
      offMs = sign * (oh * 3600 + om * 60) * 1000;
    }
    return { utcMs: Date.UTC(Y, M - 1, D, H, Mi, S) - offMs, ms };
  }
  if ((m = SYSLOG_RE.exec(ts)) !== null) {
    const [, mon, d, h, mi, s] = m;
    const M = MONTHS[mon];
    if (M === undefined) return null;
    const D = +d, H = +h, Mi = +mi, S = +s;
    if (D < 1 || D > daysInMonth(2026, M)) return null;
    if (H > 23 || Mi > 59 || S > 59) return null;
    return { utcMs: Date.UTC(2026, M, D, H, Mi, S), ms: 0 };
  }
  if (EPOCH_RE.test(ts)) {
    return { utcMs: parseInt(ts, 10) * 1000, ms: 0 };
  }
  return null;
}

function toUtcIso(utcMs, ms) {
  const d = new Date(utcMs);
  const p = (n) => String(n).padStart(2, '0');
  return (
    `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}` +
    `T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}.${String(ms).padStart(3, '0')}Z`
  );
}

// ---------------------------------------------------------------- self-checks (anchors from PROMPT.md)
if (toUtcIso(1796063645 * 1000, 0) !== '2026-11-30T18:34:05.000Z') {
  throw new Error('epoch anchor mismatch: 1796063645');
}
if (toUtcIso(Date.UTC(2026, 11, 1, 0, 30, 0) - 3600000, 0) !== '2026-11-30T23:30:00.000Z') {
  throw new Error('offset anchor mismatch: 2026-12-01T00:30:00+01:00');
}
if (parseTimestamp('2026-11-30T25:61:99+01:00') !== null) {
  throw new Error('invalid clock value 25:61:99 was accepted');
}
if (parseTimestamp('2026-02-30T12:00:00Z') !== null) {
  throw new Error('Feb 30 was accepted');
}

// ---------------------------------------------------------------- main pass
const events = [];
const seenEntries = new Map(); // raw line bytes -> first source_line
let dupRemoved = 0;
let malformedCount = 0;
let continuationCount = 0;
const malformedLines = [];
const dupLines = [];
const continuationGroups = []; // { entryLine, entryLevel, lines: [lineNos] }
let lastErrorEvent = null;

for (let i = 0; i < totalLines; i++) {
  const line = lines[i];
  const lineNo = i + 1;

  // 1) continuation line?
  if (line.length > 0 && (line[0] === ' ' || line[0] === '\t')) {
    if (WS_ONLY_RE.test(line)) {
      malformedCount++;
      malformedLines.push(lineNo);
      continue;
    }
    if (!lastErrorEvent) {
      // indented line with no preceding ERROR entry -> malformed
      malformedCount++;
      malformedLines.push(lineNo);
      continue;
    }
    lastErrorEvent.stack.push(line.trim());
    continuationCount++;
    const g = continuationGroups.find((g) => g.entryLine === lastErrorEvent.source_line);
    if (g) g.lines.push(lineNo);
    continue;
  }

  // 2) entry line?
  const m = ENTRY_RE.exec(line);
  if (!m) {
    malformedCount++;
    malformedLines.push(lineNo);
    continue;
  }
  const [, ts, level, service, message] = m;
  if (!LEVEL_SET.has(level) || !SERVICE_SET.has(service)) {
    malformedCount++;
    malformedLines.push(lineNo);
    continue;
  }
  if (!message.trim()) {
    malformedCount++;
    malformedLines.push(lineNo);
    continue;
  }
  const t = parseTimestamp(ts);
  if (t === null) {
    malformedCount++;
    malformedLines.push(lineNo);
    continue;
  }

  // 3) dedup on raw bytes (entry lines only)
  if (seenEntries.has(line)) {
    dupRemoved++;
    dupLines.push(lineNo);
    continue;
  }
  seenEntries.set(line, lineNo);

  const ev = {
    id: lineNo,
    timestamp: toUtcIso(t.utcMs, t.ms),
    service,
    level,
    message: message.trim(),
    stack: null,
    source_line: lineNo,
  };
  if (level === 'ERROR') {
    ev.stack = []; // temp array; finalized below
    lastErrorEvent = ev;
    continuationGroups.push({ entryLine: lineNo, entryLevel: level, lines: [] });
  }
  events.push(ev);
}

// finalize stacks
for (const ev of events) {
  if (Array.isArray(ev.stack)) ev.stack = ev.stack.length > 0 ? ev.stack.join('\n') : null;
}

// ---------------------------------------------------------------- write outputs
mkdirSync(OUT_DIR, { recursive: true });

const eventsJson = JSON.stringify(events, null, 2) + '\n';
writeFileSync(join(OUT_DIR, 'events.json'), eventsJson, 'utf8');

const countEvents = (svc, lvl) =>
  events.filter((e) => (svc === 'ALL' || e.service === svc) && (lvl === 'ALL' || e.level === lvl)).length;

const rows = [];
for (const s of SERVICES) for (const l of LEVELS) rows.push(`events,${s},${l},${countEvents(s, l)}`);
for (const l of LEVELS) rows.push(`events,ALL,${l},${countEvents('ALL', l)}`);
rows.push(`events,ALL,ALL,${events.length}`);
rows.push(`duplicates_removed,ALL,ALL,${dupRemoved}`);
rows.push(`malformed_skipped,ALL,ALL,${malformedCount}`);

const csv = 'metric,service,level,count\n' + rows.join('\n') + '\n';
writeFileSync(join(OUT_DIR, 'summary.csv'), csv, 'utf8');

// ---------------------------------------------------------------- report
console.log(`events: ${events.length}`);
console.log(`duplicates_removed: ${dupRemoved} -> second occurrences at lines: ${dupLines.join(', ')}`);
console.log(`malformed_skipped: ${malformedCount} -> lines: ${malformedLines.join(', ')}`);
console.log(`continuation lines: ${continuationCount}`);
for (const g of continuationGroups) {
  console.log(`  stack for entry line ${g.entryLine} (${g.entryLevel}): ${g.lines.join(', ')}`);
}
console.log(`summary: ${totalLines} = ${events.length} events + ${dupRemoved} dups + ${malformedCount} malformed + ${continuationCount} continuations`);
