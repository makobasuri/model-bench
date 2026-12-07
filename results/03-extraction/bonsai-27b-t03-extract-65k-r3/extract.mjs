#!/usr/bin/env node
// parse input/server.log -> output/events.json + output/summary.csv
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const raw = readFileSync('input/server.log', 'utf8');
let lines = raw.split('\n');
if (lines.length && lines[lines.length - 1] === '') lines.pop();

const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m 1-based

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2})/;
const SYSLOG_RE = /^([A-Z][a-z]{2}) (\d{2}) (\d{2}):(\d{2}):(\d{2})/;
const EPOCH_RE = /^(\d{10}) /;

function parseISO(s) {
  const m = ISO_RE.exec(s);
  if (!m) return null;
  const [y, mo, d, h, mi, sec, ms, off] = m.slice(1).map((x, i) => (i === 6 && x === undefined ? '000' : x));
  const year = +y, month = +mo, day = +d, hour = +h, min = +mi, sec2 = +sec, milli = +ms;
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  if (hour > 23 || min > 59 || sec2 > 59) return null;
  let offMs = 0;
  if (off !== 'Z') {
    const sign = off[0] === '-' ? -1 : 1;
    const oh = +off.slice(1, 3), om = +off.slice(4, 6);
    if (oh > 23 || om > 59) return null;
    offMs = sign * (oh * 3600 + om * 60) * 1000;
  }
  return Date.UTC(year, month - 1, day, hour, min, sec2, milli) - offMs;
}

function parseSyslog(s) {
  const m = SYSLOG_RE.exec(s);
  if (!m) return null;
  const month = MONTHS[m[1]];
  if (month === undefined) return null;
  const day = +m[2], hour = +m[3], min = +m[4], sec = +m[5];
  if (day < 1 || day > daysInMonth(2026, month) || hour > 23 || min > 59 || sec > 59) return null;
  return Date.UTC(2026, month - 1, day, hour, min, sec, 0);
}

function formatUTC(ms) {
  const d = new Date(ms);
  const p = (n, w) => String(n).padStart(w, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1, 2)}-${p(d.getUTCDate(), 2)}T${p(d.getUTCHours(), 2)}:${p(d.getUTCMinutes(), 2)}:${p(d.getUTCSeconds(), 2)}.${p(d.getUTCMilliseconds(), 3)}Z`;
}

// Returns {timestamp, level, service, message} or null
function parseEntryLine(line) {
  let ts = null, rest;
  let m = ISO_RE.exec(line);
  if (m) { ts = parseISO(m[0]); if (ts === null) return null; rest = line.slice(m[0].length); }
  else if (m = SYSLOG_RE.exec(line)) { ts = parseSyslog(m[0]); if (ts === null) return null; rest = line.slice(m[0].length); }
  else if (m = EPOCH_RE.exec(line)) { ts = +m[1] * 1000; rest = line.slice(10); }
  else return null;
  const em = /^ (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.+)$/.exec(rest);
  if (!em) return null;
  const message = em[3].trim();
  if (message === '') return null;
  return { timestamp: formatUTC(ts), level: em[1], service: em[2], message };
}

const events = [];
const seen = new Set();
let lastEntry = null; // { level, ev }
let duplicates = 0, malformed = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i], no = i + 1;
  if (line === '' || /^\s+$/.test(line)) { malformed++; continue; }
  if (line[0] === ' ' || line[0] === '\t') {
    if (lastEntry && lastEntry.level === 'ERROR') {
      const st = lastEntry.ev.stack;
      const trimmed = line.trim();
      if (trimmed === '') { malformed++; continue; }
      lastEntry.ev.stack = (st === null ? [] : st).concat(trimmed);
    } else malformed++;
    continue;
  }
  const p = parseEntryLine(line);
  if (!p) { malformed++; continue; }
  if (seen.has(line)) { duplicates++; continue; }
  seen.add(line);
  const ev = { id: no, timestamp: p.timestamp, service: p.service, level: p.level, message: p.message, stack: null, source_line: no };
  events.push(ev);
  lastEntry = { level: p.level, ev };
}

// finalize stacks
for (const ev of events) if (Array.isArray(ev.stack)) ev.stack = ev.stack.length ? ev.stack.join('\n') : null;

mkdirSync('output', { recursive: true });
writeFileSync('output/events.json', JSON.stringify(events, null, 2) + '\n');

const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const cnt = (s, l) => events.filter((e) => (s === 'ALL' || e.service === s) && (l === 'ALL' || e.level === l)).length;
const rows = [];
for (const s of SERVICES) for (const l of LEVELS) rows.push(`events,${s},${l},${cnt(s, l)}`);
for (const l of LEVELS) rows.push(`events,ALL,${l},${cnt('ALL', l)}`);
rows.push(`events,ALL,ALL,${events.length}`);
rows.push(`duplicates_removed,ALL,ALL,${duplicates}`);
rows.push(`malformed_skipped,ALL,ALL,${malformed}`);
writeFileSync('output/summary.csv', 'metric,service,level,count\n' + rows.join('\n') + '\n');

console.log(`events=${events.length} duplicates=${duplicates} malformed=${malformed} lines=${lines.length}`);
