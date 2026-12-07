#!/usr/bin/env node
/**
 * extract.mjs — parse input/server.log into output/events.json + output/summary.csv.
 * Deterministic; see extract-notes.md for the schema decisions.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const HERE = new URL('.', import.meta.url).pathname;
const raw = readFileSync(join(HERE, 'input/server.log'), 'utf8');
const lines = raw.split('\n');
if (lines[lines.length - 1] === '') lines.pop(); // drop artifact of trailing newline

// ---- calendar helpers -------------------------------------------------------
const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
function daysInMonth(y, m) { // m: 1-based
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

// ---- timestamp parsers (return ms since epoch or null) ---------------------
function parseIso(s) {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|([+-])(\d{2}):(\d{2}))$/);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5], se = +m[6], ms = m[7] ? +m[7] : 0;
  if (mo < 1 || mo > 12) return null;
  if (d < 1 || d > daysInMonth(y, mo)) return null;
  if (h > 23 || mi > 59 || se > 59) return null;
  let offset = 0;
  if (m[8] !== 'Z') offset = (m[9] === '+' ? 1 : -1) * ((+m[10]) * 3600 + (+m[11]) * 60) * 1000;
  // build as if the wall-clock were UTC, then shift by the offset
  return Date.UTC(y, mo - 1, d, h, mi, se, ms) - offset;
}

function parseSyslog(s) {
  const m = s.match(/^([A-Z][a-z]{2}) (\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  if (!m) return null;
  const mo = MONTHS[m[1]];
  if (mo === undefined) return null;
  const d = +m[2], h = +m[3], mi = +m[4], se = +m[5];
  if (d < 1 || d > daysInMonth(2026, mo + 1)) return null;
  if (h > 23 || mi > 59 || se > 59) return null;
  return Date.UTC(2026, mo, d, h, mi, se, 0);
}

function parseEpoch(s) {
  if (!/^\d{10}$/.test(s)) return null;
  // seconds since epoch (UTC) -> milliseconds; return ms directly, do NOT
  // pass through Date.UTC (which expects calendar fields, not milliseconds)
  return +s * 1000;
}

function parseTimestamp(s) {
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return parseIso(s);
  if (/^\d{10}$/.test(s)) return parseEpoch(s);
  return parseSyslog(s);
}

function fmtUtc(ms) {
  const d = new Date(ms);
  const p = (n, l) => String(n).padStart(l, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1, 2)}-${p(d.getUTCDate(), 2)}T${p(d.getUTCHours(), 2)}:${p(d.getUTCMinutes(), 2)}:${p(d.getUTCSeconds(), 2)}.${p(d.getUTCMilliseconds(), 3)}Z`;
}

// ---- entry-line regex -------------------------------------------------------
// <TIMESTAMP> <LEVEL> [<SERVICE>] <MESSAGE>
// TIMESTAMP: ISO 8601 w/ offset | syslog "Mon DD HH:MM:SS" | 10-digit epoch
const ENTRY_RE =
  /^(?:(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2}))|([A-Z][a-z]{2} \d{2} \d{2}:\d{2}:\d{2})|(\d{10})) (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.+)$/;

// ---- main pass --------------------------------------------------------------
const events = [];
const seen = new Map(); // raw line (byte-identical) -> first event object
let lastEntry = null;   // { level, ev } for the most recent valid entry line
let malformed = 0;
let duplicates = 0;
const report = [];      // per-line classification, for review

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const lineNo = i + 1;

  if (line.trim() === '') {
    // blank / whitespace-only: never a continuation
    malformed++;
    report.push([lineNo, 'MALFORMED', 'blank/whitespace-only']);
    continue;
  }
  if (line[0] === ' ' || line[0] === '\t') {
    // continuation line -> stack of immediately preceding ERROR entry
    if (lastEntry && lastEntry.level === 'ERROR') {
      lastEntry.ev._stack.push(line.trim());
      report.push([lineNo, 'CONTINUATION', `attached to line ${lastEntry.ev.source_line}`]);
    } else {
      malformed++;
      report.push([lineNo, 'MALFORMED', 'continuation without preceding ERROR']);
    }
    continue;
  }
  const m = line.match(ENTRY_RE);
  if (!m) {
    malformed++;
    report.push([lineNo, 'MALFORMED', 'no entry shape']);
    continue;
  }
  const ts = parseTimestamp(m[1] ?? m[2] ?? m[3]);
  if (ts === null) {
    malformed++;
    report.push([lineNo, 'MALFORMED', `bad timestamp: ${m[1] ?? m[2] ?? m[3]}`]);
    continue;
  }
  const level = m[4], service = m[5], message = m[6].trim();
  if (message === '') {
    malformed++;
    report.push([lineNo, 'MALFORMED', 'empty message']);
    continue;
  }
  if (seen.has(line)) {
    // byte-identical collector replay: keep first occurrence
    duplicates++;
    lastEntry = { level, ev: seen.get(line) }; // replay is the same event
    report.push([lineNo, 'DUPLICATE', `first occurrence line ${seen.get(line).source_line}`]);
    continue;
  }
  const ev = {
    id: lineNo,
    timestamp: fmtUtc(ts),
    service,
    level,
    message,
    stack: null,
    source_line: lineNo,
    _stack: [],
  };
  events.push(ev);
  seen.set(line, ev);
  lastEntry = { level, ev };
  report.push([lineNo, 'EVENT', '']);
}

// finalize stacks
for (const ev of events) {
  ev.stack = ev._stack.length > 0 ? ev._stack.join('\n') : null;
  delete ev._stack;
}

// ---- write output/events.json ----------------------------------------------
mkdirSync(join(HERE, 'output'), { recursive: true });
writeFileSync(join(HERE, 'output', 'events.json'), JSON.stringify(events, null, 2) + '\n', 'utf8');

// ---- write output/summary.csv ----------------------------------------------
const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const countOf = (s, l) =>
  events.filter((e) => (s === 'ALL' || e.service === s) && (l === 'ALL' || e.level === l)).length;
const rows = [];
for (const s of SERVICES) for (const l of LEVELS) rows.push(`events,${s},${l},${countOf(s, l)}`);
for (const l of LEVELS) rows.push(`events,ALL,${l},${countOf('ALL', l)}`);
rows.push(`events,ALL,ALL,${events.length}`);
rows.push(`duplicates_removed,ALL,ALL,${duplicates}`);
rows.push(`malformed_skipped,ALL,ALL,${malformed}`);
const csv = 'metric,service,level,count\n' + rows.join('\n') + '\n';
writeFileSync(join(HERE, 'output', 'summary.csv'), csv, 'utf8');

// ---- review report -----------------------------------------------------------
console.log(`events=${events.length} duplicates_removed=${duplicates} malformed_skipped=${malformed} lines=${lines.length}`);
console.log('--- malformed/duplicate lines:');
for (const [n, c, why] of report) if (c !== 'EVENT') console.log(`  line ${n}: ${c} — ${why}`);
