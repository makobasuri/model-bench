import { readFileSync, writeFileSync, mkdirSync } from 'fs';

// --- constants ---
const SERVICES = new Set(['api', 'auth', 'db', 'worker']);
const VALID_LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const MONTH_MAP = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11
};

// --- helpers ---
function daysInMonth(year, month /* 1-based */) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function formatUTC(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}T${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')}:${String(d.getUTCSeconds()).padStart(2,'0')}.${String(d.getUTCMilliseconds()).padStart(3,'0')}Z`;
}

/** Validate date/time against calendar rules */
function validDT(y, m, d, h, mi, s) {
  if (m < 1 || m > 12) return false;
  if (d < 1 || d > daysInMonth(y, m)) return false;
  if (h > 23 || mi > 59 || s > 59) return false;
  return true;
}

/** Parse ISO-8601 offset timestamp → UTC ms or null */
function parseISO(tsStr) {
  const re = /^(?<y>\d{4})-(?<m>\d{2})-(?<d>\d{2})T(?<H>\d{2}):(?<M>\d{2}):(?<S>\d{2})(?:\.(?<f>\d+))?(?<tz>[+-]\d{2}:\d{2}|Z)$/;
  const m = re.exec(tsStr);
  if (!m) return null;
  const g = m.groups;
  const yr = +g.y, mo = +g.m, dy = +g.d, hr = +g.H, mn = +g.M, sc = +g.S;
  if (!validDT(yr, mo, dy, hr, mn, sc)) return null;
  let utcMs = Date.UTC(yr, mo - 1, dy, hr, mn, sc);
  if (g.f) {
    utcMs += +(g.f.padEnd(3, '0').slice(0, 3));
  }
  if (g.tz !== 'Z') {
    const sign = g.tz[0] === '+' ? -1 : 1;
    utcMs += sign * (+g.tz.slice(1, 3) * 3600 + +g.tz.slice(4, 6) * 60) * 1000;
  }
  return utcMs;
}

/** Parse syslog "Mon DD HH:MM:SS" → UTC ms (year 2026) or null */
function parseSyslog(monStr, day, time) {
  const monNum = MONTH_MAP[monStr];
  if (monNum === undefined) return null;
  const parts = time.split(':');
  if (parts.length !== 3) return null;
  const h = +parts[0], mi = +parts[1], s = +parts[2];
  if (isNaN(h) || isNaN(mi) || isNaN(s)) return null;
  if (!validDT(2026, monNum + 1, +day, h, mi, s)) return null;
  return Date.UTC(2026, monNum, +day, h, mi, s);
}

/** Parse 10-digit epoch → UTC ms or null */
function parseEpoch(str) {
  return /^\d{10}$/.test(str) ? +str * 1000 : null;
}

// --- main parse ---
const input  = readFileSync('input/server.log', 'utf8');
const rawLines = input.split('\n');
let N = rawLines.length;
let effN = (rawLines[N - 1] === '') ? N - 1 : N; // actual number of lines

// Phase 1: mark continuation lines (start with space/tab AND not whitespace-only)
const isCont = new Array(effN).fill(false);
for (let i = 0; i < effN; i++) {
  const ch = rawLines[i][0];
  if (ch === ' ' || ch === '\t') {
    if (rawLines[i].trim().length > 0) isCont[i] = true;
  }
}

// Phase 2: build events
const seenRaw   = new Map();   // rawLine -> first occurrence source_line
const events    = [];
let malformed   = 0;
let dupes       = 0;

for (let i = 0; i < effN; i++) {
  const line     = rawLines[i];
  const lineNo   = i + 1;          // 1-based

  // ---------- continuation? ----------
  if (isCont[i]) {
    // Attach to most recent ERROR event without a stack yet
    if (events.length > 0 &&
        events[events.length - 1].level === 'ERROR' &&
        events[events.length - 1]._stackArr !== undefined) {
      events[events.length - 1]._stackArr.push(line.trim());
    } else {
      // Orphaned continuation → malformed
      malformed++;
    }
    continue;
  }

  // ---------- blank / whitespace-only? ----------
  if (line.trim().length === 0) { malformed++; continue; }

  // ---------- try to parse as log entry ----------
  // We need: TIMESTAMP LEVEL [SERVICE] MESSAGE
  // Try three timestamp formats, each returning {tsMs, rest}:
  //   rest = everything after the timestamp portion

  let tsMs = null, rest = '';

  // Format 1: ISO-8601 with offset
  if (tsMs === null) {
    const m = /^(?<ts>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:[+-]\d{2}:\d{2}|Z))\s(?<rest>.*)$/.exec(line);
    if (m) {
      tsMs = parseISO(m.groups.ts);
      rest = m.groups.rest || '';
    }
  }

  // Format 2: epoch (10 digits at start)
  if (tsMs === null) {
    const m = /^(\d{10})(\s)(?<rest>.*)$/.exec(line);
    if (m) {
      tsMs = parseEpoch(m[1]);
      rest = m.groups.rest || '';
    }
  }

  // Format 3: syslog style
  if (tsMs === null) {
    const m = /^(?<month>[A-Z][a-z]{2})\s+(?<day>\d{1,2})\s+(?<time>\d{2}:\d{2}:\d{2})\s(?<rest>.*)$/.exec(line);
    if (m) {
      tsMs = parseSyslog(m.groups.month, m.groups.day, m.groups.time);
      rest = m.groups.rest || '';
    }
  }

  // If no timestamp found → malformed
  if (tsMs === null) { malformed++; continue; }

  // Parse LEVEL [SERVICE] MESSAGE from rest
  // Level is the first whitespace-delimited token
  const levelMatch = rest.match(/^(DEBUG|INFO|WARN|ERROR)(\s)(.*)$/s);
  if (!levelMatch) { malformed++; continue; }
  const level = levelMatch[1];
  const afterLevel = levelMatch[3];  // should be [service] message

  // Service is [...]
  const svcMatch = afterLevel.match(/^\[(api|auth|db|worker)\]?(.*)/);
  if (!svcMatch) { malformed++; continue; }
  const service = svcMatch[1];
  const messagePart = svcMatch[2] || '';

  // Message must be non-empty after trimming
  const msgTrimmed = messagePart.trim();
  if (msgTrimmed.length === 0) { malformed++; continue; }

  // ---------- deduplication ----------
  if (seenRaw.has(line)) {
    dupes++;
    continue;
  }
  seenRaw.set(line, lineNo);

  // ---------- create event ----------
  const ev = {
    id: lineNo,
    timestamp: formatUTC(tsMs),
    service,
    level,
    message: msgTrimmed,
    source_line: lineNo,
  };

  // Reserve stack for potential attachment
  if (level === 'ERROR') {
    ev.stack = null;
    ev._stackArr = [];   // temporary
  } else {
    ev.stack = null;
  }

  events.push(ev);
}

// Attach accumulated stacks
for (const ev of events) {
  if (ev.level === 'ERROR' && ev._stackArr !== undefined) {
    ev.stack = ev._stackArr.join('\n') || null;
    delete ev._stackArr;
  }
}

// Write output/events.json
mkdirSync('output', { recursive: true });
writeFileSync('output/events.json', JSON.stringify(events, null, 2) + '\n', 'utf8');

// ---------- CSV ----------
const counts = {};
for (const s of ['api','auth','db','worker'])
  for (const l of VALID_LEVELS)
    counts[`${s},${l}`] = 0;
const lvlTotals = {};
for (const l of VALID_LEVELS) lvlTotals[l] = 0;

for (const ev of events) {
  counts[`${ev.service},${ev.level}`]++;
  lvlTotals[ev.level]++;
}
const totalEvents = events.length;

let csv = 'metric,service,level,count\n';
for (const s of ['api','auth','db','worker'])
  for (const l of VALID_LEVELS)
    csv += `events,${s},${l},${counts[`${s},${l}`]}\n`;
for (const l of VALID_LEVELS)
  csv += `events,ALL,${l},${lvlTotals[l]}\n`;
csv += `events,ALL,ALL,${totalEvents}\n`;
csv += `duplicates_removed,ALL,ALL,${dupes}\n`;
csv += `malformed_skipped,ALL,ALL,${malformed}\n`;
writeFileSync('output/summary.csv', csv, 'utf8');

console.log(`Done: ${events.length} events, ${dupes} duplicates, ${malformed} malformed`);
