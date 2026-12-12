#!/usr/bin/env node
// Parser for input/server.log -> output/events.json + output/summary.csv
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const RAW = readFileSync(join(HERE, 'input', 'server.log'), 'utf8');
// Split into physical lines; file ends with \n so drop the trailing empty artifact.
let lines = RAW.split('\n');
if (lines[lines.length - 1] === '') lines.pop();

const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };

const daysInMonth = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

// ---- timestamp parsers; each returns UTC ms + fractional ms, or null if malformed
function parseIso(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2})$/.exec(s);
  if (!m) return null;
  const [, ys, ms, ds, hs, mins, ss, fs, off] = m;
  const y = +ys, mo = +ms, d = +ds, h = +hs, mi = +mins, sec = +ss;
  if (mo < 1 || mo > 12) return null;
  if (d < 1 || d > daysInMonth(y, mo - 1)) return null;
  if (h > 23 || mi > 59 || sec > 59) return null;
  let sign = 1, oh = 0, om = 0;
  if (off !== 'Z') {
    const om2 = /^([+-])(\d{2}):(\d{2})$/.exec(off);
    if (!om2) return null;
    sign = om2[1] === '-' ? -1 : 1;
    oh = +om2[2]; om = +om2[3];
    if (oh > 23 || om > 59) return null;
  }
  // UTC = local - offset
  const utcMs = Date.UTC(y, mo - 1, d, h, mi, sec) - sign * (oh * 3600 + om) * 1000;
  return { ms: utcMs, frac: fs !== undefined ? fs : '000' };
}

function parseSyslog(s) {
  const m = /^([A-Z][a-z]{2}) (\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(s);
  if (!m) return null;
  const mo = MONTHS[m[1]];
  if (!mo) return null;
  const d = +m[2], h = +m[3], mi = +m[4], sec = +m[5];
  if (d < 1 || d > daysInMonth(2026, mo - 1)) return null;
  if (h > 23 || mi > 59 || sec > 59) return null;
  const ms = Date.UTC(2026, mo - 1, d, h, mi, sec); // year 2026, already UTC
  return { ms, frac: '000' };
}

function parseEpoch(s) {
  if (!/^\d{10}$/.test(s)) return null;
  return { ms: +s * 1000, frac: '000' };
}

function fmtUtc(ms, frac) {
  const d = new Date(ms);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(d.getUTCFullYear(), 4)}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}.${frac}Z`;
}

// ---- main scan
const events = [];
const seenRaw = new Set();
let duplicates = 0;
let malformed = 0;
let current = null; // last parsed (non-duplicate?) entry awaiting possible continuation lines

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const lineNo = i + 1;

  // Continuation line: first char is space/tab AND line is not whitespace-only.
  if (/^[ \t]/.test(line)) {
    if (line.trim() === '') { malformed++; continue; } // whitespace-only: never a continuation
    if (current !== null) {
      current.stackLines.push(line.trim());
    } else {
      malformed++; // no preceding ERROR to attach to
    }
    continue;
  }

  if (line === '') { malformed++; continue; }

  // Attempt entry parse: TIMESTAMP LEVEL [SERVICE] MESSAGE
  let ts = null;
  let rest = line;
  for (const parser of [parseIso, parseSyslog, parseEpoch]) {
    // timestamp token(s): ISO/epoch are single tokens; syslog is 3 tokens
    let m;
    if (parser === parseSyslog) {
      m = /^([A-Z][a-z]{2} \d{2} \d{2}:\d{2}:\d{2})( |$)/.exec(line);
    } else {
      m = /^([^\s]+)( |$)/.exec(line);
    }
    if (!m) continue;
    const parsed = parser(m[1]);
    if (parsed) { ts = parsed; rest = line.slice(m[1].length + 1); break; }
  }
  if (!ts) { malformed++; current = null; continue; }

  const em = /^(DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.*)$/.exec(rest);
  if (!em) { malformed++; current = null; continue; }
  const [, level, service, rawMsg] = em;
  const message = rawMsg.trim();
  if (message === '') { malformed++; current = null; continue; } // empty message -> malformed

  // Dedup: byte-identical raw lines, keep first occurrence.
  if (seenRaw.has(line)) { duplicates++; continue; }
  seenRaw.add(line);

  const ev = {
    id: lineNo,
    timestamp: fmtUtc(ts.ms, ts.frac),
    service,
    level,
    message,
    stack: null,
    stackLines: [],
    source_line: lineNo,
  };
  events.push(ev);
  current = level === 'ERROR' ? ev : null;
}

// finalize: join stack lines
for (const ev of events) {
  ev.stack = ev.stackLines.length ? ev.stackLines.join('\n') : null;
  delete ev.stackLines;
}

// ---- outputs
mkdirSync(join(HERE, 'output'), { recursive: true });
writeFileSync(join(HERE, 'output', 'events.json'), JSON.stringify(events, null, 2) + '\n');

const count = (svc, lvl) =>
  events.filter((e) => (svc === 'ALL' || e.service === svc) && (lvl === 'ALL' || e.level === lvl)).length;

const rows = ['metric,service,level,count'];
for (const s of SERVICES) for (const l of LEVELS) rows.push(`events,${s},${l},${count(s, l)}`);
for (const l of LEVELS) rows.push(`events,ALL,${l},${count('ALL', l)}`);
rows.push(`events,ALL,ALL,${events.length}`);
rows.push(`duplicates_removed,ALL,ALL,${duplicates}`);
rows.push(`malformed_skipped,ALL,ALL,${malformed}`);
writeFileSync(join(HERE, 'output', 'summary.csv'), rows.join('\n') + '\n');

console.log(`events=${events.length} duplicates=${duplicates} malformed=${malformed}`);
