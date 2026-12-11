#!/usr/bin/env node
// Task 03 — parse input/server.log into output/events.json + output/summary.csv
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const LOG = join(HERE, 'input', 'server.log');
const OUT_DIR = join(HERE, 'output');

const LEVEL_SET = new Set(['DEBUG', 'INFO', 'WARN', 'ERROR']);
const SERVICE_SET = new Set(['api', 'auth', 'db', 'worker']);
const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };

function daysInMonth(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }

// ---- timestamp parsers: return {tsMs} on success, null on invalid ----
function parseIso(ts) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2})$/.exec(ts);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3], hh = +m[4], mi = +m[5], ss = +m[6];
  if (mo < 1 || mo > 12) return null;
  if (d < 1 || d > daysInMonth(y, mo - 1)) return null;
  if (hh > 23 || mi > 59 || ss > 59) return null;
  const off = m[8];
  let offMin = 0;
  if (off !== 'Z') {
    const oh = +off.slice(1, 3), om = +off.slice(4, 6);
    if (oh > 23 || om > 59) return null;
    offMin = (off[0] === '-' ? -1 : 1) * (oh * 60 + om);
  }
  const ms = m[7] ? +m[7] : 0;
  return Date.UTC(y, mo - 1, d, hh, mi, ss, ms) - offMin * 60000;
}

function parseSyslog(ts) {
  const m = /^([A-Z][a-z]{2}) (\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(ts);
  if (!m) return null;
  const mo = MONTHS[m[1]];
  if (!mo) return null;
  const d = +m[2], hh = +m[3], mi = +m[4], ss = +m[5];
  if (d < 1 || d > daysInMonth(2026, mo - 1)) return null;
  if (hh > 23 || mi > 59 || ss > 59) return null;
  return Date.UTC(2026, mo - 1, d, hh, mi, ss, 0); // already UTC, year 2026
}

function parseEpoch(ts) {
  if (!/^\d{10}$/.test(ts)) return null;
  return +ts * 1000; // UTC
}

// Split a candidate line into (timestamp, level, service, message) or null.
function splitEntry(line) {
  // syslog style first (timestamp itself contains spaces)
  let m = /^([A-Z][a-z]{2} \d{2} \d{2}:\d{2}:\d{2}) (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] ([\s\S]*)$/.exec(line);
  if (!m) {
    // ISO or epoch (single token)
    m = /^(\S+) (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] ([\s\S]*)$/.exec(line);
  }
  if (!m) return null;
  const [, ts, level, service, message] = m;
  return { ts, level, service, message };
}

const raw = readFileSync(LOG, 'utf8');
const lines = raw.split('\n');
if (lines.length && lines[lines.length - 1] === '') lines.pop(); // trailing newline -> not a line

const events = [];
const seenRaw = new Set();
let duplicatesRemoved = 0;
let malformedSkipped = 0;
let lastEvent = null; // for continuation attachment

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const lineNo = i + 1;

  const isIndented = line.length > 0 && (line[0] === ' ' || line[0] === '\t');

  if (isIndented) {
    if (line.trim() === '') {
      // whitespace-only line: never a continuation, malformed
      malformedSkipped++;
      continue;
    }
    // continuation line: attaches to the immediately preceding ERROR entry
    if (lastEvent && lastEvent.level === 'ERROR') {
      if (lastEvent.stack === null) lastEvent.stack = [];
      lastEvent.stack.push(line.trim());
    } else {
      malformedSkipped++;
    }
    continue;
  }

  const parts = splitEntry(line);
  if (!parts) { malformedSkipped++; continue; }

  let tsMs = null;
  if (/^\d{4}-\d{2}-\d{2}T/.test(parts.ts)) tsMs = parseIso(parts.ts);
  else if (/^[A-Z][a-z]{2} /.test(parts.ts)) tsMs = parseSyslog(parts.ts);
  else if (/^\d{10}$/.test(parts.ts)) tsMs = parseEpoch(parts.ts);
  if (tsMs === null) { malformedSkipped++; continue; }

  const message = parts.message.trim();
  if (message === '') { malformedSkipped++; continue; }

  if (seenRaw.has(line)) { duplicatesRemoved++; continue; }
  seenRaw.add(line);

  const ev = {
    id: lineNo,
    timestamp: new Date(tsMs).toISOString(), // YYYY-MM-DDTHH:mm:ss.sssZ
    service: parts.service,
    level: parts.level,
    message,
    stack: null,
    source_line: lineNo,
  };
  events.push(ev);
  lastEvent = ev;
}

// finalize stacks
for (const ev of events) {
  if (Array.isArray(ev.stack)) ev.stack = ev.stack.join('\n');
}

// ---- summary.csv ----
const count = (svc, lvl) => events.filter(e => (svc === 'ALL' || e.service === svc) && (lvl === 'ALL' || e.level === lvl)).length;
const rows = [['metric', 'service', 'level', 'count']];
for (const s of SERVICES) for (const l of LEVELS) rows.push(['events', s, l, String(count(s, l))]);
for (const l of LEVELS) rows.push(['events', 'ALL', l, String(count('ALL', l))]);
rows.push(['events', 'ALL', 'ALL', String(events.length)]);
rows.push(['duplicates_removed', 'ALL', 'ALL', String(duplicatesRemoved)]);
rows.push(['malformed_skipped', 'ALL', 'ALL', String(malformedSkipped)]);
const csv = rows.map(r => r.join(',')).join('\n') + '\n';

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'events.json'), JSON.stringify(events, null, 2) + '\n', 'utf8');
writeFileSync(join(OUT_DIR, 'summary.csv'), csv, 'utf8');

console.log(`events=${events.length} duplicates_removed=${duplicatesRemoved} malformed_skipped=${malformedSkipped} lines=${lines.length}`);