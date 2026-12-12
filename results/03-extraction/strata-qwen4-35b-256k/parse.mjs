#!/usr/bin/env node
// Task 03 — messy log extraction. Parses input/server.log into
// output/events.json + output/summary.csv per PROMPT.md.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const LOG = join(HERE, 'input', 'server.log');
const OUT = join(HERE, 'output');

const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const SERVICES_ORDER = ['api', 'auth', 'db', 'worker'];
const LEVELS_ORDER = ['DEBUG', 'INFO', 'WARN', 'ERROR'];

// Strict single-space field separators, as specified.
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2}) (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.*)$/;
const SYSLOG_RE = /^([A-Z][a-z]{2}) (\d{2}) (\d{2}):(\d{2}):(\d{2}) (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.*)$/;
const EPOCH_RE = /^(\d{10}) (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.*)$/;

function daysInMonth(y, m1) { return new Date(Date.UTC(y, m1, 0)).getUTCDate(); } // m1: 1-based
const pad = (n, w = 2) => String(n).padStart(w, '0');

function fmtUTC(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}.${pad(d.getUTCMilliseconds(), 3)}Z`;
}

// Returns { ms, level, service, message } or null if the line is not a
// well-formed entry (bad shape, bad calendar/clock values, bad offset).
function parseEntry(line) {
  let m = ISO_RE.exec(line);
  if (m) {
    const [, ys, mos, ds, hs, mis, ss, frac, off, level, service, msg] = m;
    const y = +ys, mo = +mos, d = +ds, h = +hs, mi = +mis, s = +ss;
    if (mo < 1 || mo > 12) return null;
    if (d < 1 || d > daysInMonth(y, mo)) return null;
    if (h > 23 || mi > 59 || s > 59) return null;
    let offMin;
    if (off === 'Z') {
      offMin = 0;
    } else {
      const sign = off[0] === '-' ? -1 : 1;
      const oh = +off.slice(1, 3), om = +off.slice(4, 6);
      if (oh > 23 || om > 59) return null;
      offMin = sign * (oh * 60 + om);
    }
    const ms = Date.UTC(y, mo - 1, d, h, mi, s) - offMin * 60000 + (frac ? +frac : 0);
    return { ms, level, service, msg };
  }
  m = SYSLOG_RE.exec(line);
  if (m) {
    const [, mon, ds, hs, mis, ss, level, service, msg] = m;
    const mo = MONTHS[mon];
    if (!mo) return null;
    const d = +ds, h = +hs, mi = +mis, s = +ss;
    if (d < 1 || d > daysInMonth(2026, mo)) return null;
    if (h > 23 || mi > 59 || s > 59) return null;
    return { ms: Date.UTC(2026, mo - 1, d, h, mi, s), level, service, msg };
  }
  m = EPOCH_RE.exec(line);
  if (m) {
    const [, e, level, service, msg] = m;
    return { ms: +e * 1000, level, service, msg };
  }
  return null;
}

const raw = readFileSync(LOG, 'utf8');
let lines = raw.split('\n');
if (lines.length && lines[lines.length - 1] === '') lines.pop(); // trailing newline only

const events = [];
const seenRaw = new Map(); // raw line -> first event object
let duplicates = 0;
let malformed = 0;
let continuations = 0;
const malformedLog = [];
const dupLog = [];
let lastEvent = null; // most recent valid entry (kept or dup), for stack attachment

lines.forEach((line, i) => {
  const lineNo = i + 1;
  if (/^[ \t]*$/.test(line)) { // blank / whitespace-only: never a continuation
    malformed++; malformedLog.push([lineNo, 'blank/whitespace-only']);
    return;
  }
  if (/^[ \t]/.test(line)) { // continuation line (leading space or tab)
    continuations++;
    if (lastEvent && lastEvent.level === 'ERROR') {
      lastEvent.stack = (lastEvent.stack ? lastEvent.stack + '\n' : '') + line.trim();
    } else {
      malformed--; continuations--; // orphan continuation counts as malformed instead
      malformed++; malformedLog.push([lineNo, 'orphan continuation']);
    }
    return;
  }
  const p = parseEntry(line);
  if (!p) { malformed++; malformedLog.push([lineNo, 'not a valid entry']); return; }
  const message = p.msg.trim();
  if (!message) { malformed++; malformedLog.push([lineNo, 'empty message']); return; }
  if (seenRaw.has(line)) { // byte-identical verbatim replay
    duplicates++; dupLog.push([lineNo, 'dup of line ' + seenRaw.get(line).source_line]);
    lastEvent = seenRaw.get(line);
    return;
  }
  const ev = {
    id: lineNo,
    timestamp: fmtUTC(p.ms),
    service: p.service,
    level: p.level,
    message,
    stack: null,
    source_line: lineNo,
  };
  seenRaw.set(line, ev);
  events.push(ev);
  lastEvent = ev;
});

// sanity: every line classified exactly once
const total = events.length + duplicates + malformed + continuations;
console.log(`lines=${lines.length} events=${events.length} duplicates=${duplicates} malformed=${malformed} continuations=${continuations} accounted=${total}`);
if (total !== lines.length) { console.error('ACCOUNTING MISMATCH'); process.exit(1); }

console.log('\n-- malformed lines --');
for (const [n, why] of malformedLog) console.log(`${n}: ${why} | ${JSON.stringify(lines[n - 1])}`);
console.log('\n-- duplicate lines dropped --');
for (const [n, why] of dupLog) console.log(`${n}: ${why}`);

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'events.json'), JSON.stringify(events, null, 2) + '\n', 'utf8');

const count = (svc, lvl) => events.filter((e) => (svc === 'ALL' || e.service === svc) && (lvl === 'ALL' || e.level === lvl)).length;
const rows = [['metric', 'service', 'level', 'count']];
for (const s of SERVICES_ORDER) for (const l of LEVELS_ORDER) rows.push(['events', s, l, String(count(s, l))]);
for (const l of LEVELS_ORDER) rows.push(['events', 'ALL', l, String(count('ALL', l))]);
rows.push(['events', 'ALL', 'ALL', String(events.length)]);
rows.push(['duplicates_removed', 'ALL', 'ALL', String(duplicates)]);
rows.push(['malformed_skipped', 'ALL', 'ALL', String(malformed)]);
writeFileSync(join(OUT, 'summary.csv'), rows.map((r) => r.join(',')).join('\n') + '\n', 'utf8');

console.log('\n-- sample events (first 3, last 2, all with stacks) --');
for (const e of [...events.slice(0, 3), ...events.slice(-2)]) console.log(JSON.stringify(e));
for (const e of events) if (e.stack) console.log(JSON.stringify(e));