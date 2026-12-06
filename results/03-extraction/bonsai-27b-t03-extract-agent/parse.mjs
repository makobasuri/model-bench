import { readFileSync, writeFileSync } from 'node:fs';

const raw = readFileSync('input/server.log', 'utf8');
// Split on \n; drop a single trailing empty element if the file ends with a newline.
let lines = raw.split('\n');
if (lines.length && lines[lines.length - 1] === '') lines.pop();

const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const MONTHS = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 };

function daysInMonth(y, mo) { // mo 1-based
  return new Date(Date.UTC(y, mo, 0)).getUTCDate();
}
function validCalDate(y, mo, d) {
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo);
}

// Returns {utcMs, hasFrac} or null. The input `line` starts at the timestamp.
function parseTimestamp(line) {
  // 1) ISO 8601 with offset
  let m = line.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2}) /);
  if (m) {
    const [, y, mo, d, h, mi, s, ms, off] = m;
    const Y = +y, M = +mo, D = +d, H = +h, MI = +mi, S = +s;
    const msVal = ms === undefined ? 0 : +ms;
    const hasFrac = ms !== undefined;
    if (!validCalDate(Y, M, D)) return null;
    if (H > 23 || MI > 59 || S > 59) return null;
    let offsetMs = 0;
    if (off !== 'Z') {
      const sign = off[0] === '-' ? -1 : 1;
      const oh = +off.slice(1, 3), om = +off.slice(4, 6);
      offsetMs = sign * (oh * 3600 + om * 60) * 1000;
    }
    const localMs = Date.UTC(Y, M - 1, D, H, MI, S, msVal);
    return { utcMs: localMs - offsetMs, hasFrac };
  }
  // 2) Syslog: "Mon DD HH:MM:SS" (year 2026, UTC)
  m = line.match(/^([A-Z][a-z]{2}) (\d{1,2}) (\d{2}):(\d{2}):(\d{2}) /);
  if (m) {
    const [, mon, d, h, mi, s] = m;
    const mo = MONTHS[mon];
    const D = +d, H = +h, MI = +mi, S = +s;
    if (mo === undefined || !validCalDate(2026, mo + 1, D)) return null;
    if (H > 23 || MI > 59 || S > 59) return null;
    return { utcMs: Date.UTC(2026, mo, D, H, MI, S, 0), hasFrac: false };
  }
  // 3) Unix epoch seconds (exactly 10 digits, UTC)
  m = line.match(/^(\d{10}) /);
  if (m) {
    const epoch = +m[1];
    return { utcMs: epoch * 1000, hasFrac: false };
  }
  return null;
}

function formatUtc(ms) {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const h = String(d.getUTCHours()).padStart(2, '0');
  const mi = String(d.getUTCMinutes()).padStart(2, '0');
  const s = String(d.getUTCSeconds()).padStart(2, '0');
  const ms3 = String(d.getUTCMilliseconds()).padStart(3, '0');
  return `${y}-${mo}-${day}T${h}:${mi}:${s}.${ms3}Z`;
}

// The remainder after the timestamp: "LEVEL [SERVICE] MESSAGE"
const REST_RE = /^(\S+) \[(\S+)\] (.+)$/;

const events = [];
const seenLines = new Set(); // raw-line dedup (valid entries only)
const firstLineOf = new Map(); // raw line -> line number of first occurrence
let duplicatesRemoved = 0;
let malformedSkipped = 0;
let pendingError = null; // last kept ERROR event (with open stack), or null
let report = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const lineNo = i + 1;

  if (line.length > 0 && (line[0] === ' ' || line[0] === '\t')) {
    // Continuation candidate (leading space or tab)
    if (line.trim() === '') {
      // whitespace-only: NEVER a continuation
      malformedSkipped++;
      report.push([lineNo, 'MALFORMED', 'whitespace-only line', line]);
    } else if (pendingError !== null) {
      pendingError.stackLines.push(line.trim());
      report.push([lineNo, 'CONTINUATION', `-> line ${pendingError.source_line}`, line]);
    } else {
      malformedSkipped++;
      report.push([lineNo, 'MALFORMED', 'continuation w/o preceding ERROR', line]);
    }
    continue;
  }

  // Non-continuation line: try to parse as an entry
  const ts = parseTimestamp(line);
  if (ts === null) {
    malformedSkipped++;
    report.push([lineNo, 'MALFORMED', 'bad/no timestamp', line]);
    pendingError = null;
    continue;
  }

  // Compute rest by stripping the timestamp prefix: find the position after the timestamp token.
  let prefixLen;
  {
    const isoM = line.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2}) /);
    if (isoM) prefixLen = isoM[0].length;
    else {
      const sysM = line.match(/^([A-Z][a-z]{2}) (\d{1,2}) (\d{2}):(\d{2}):(\d{2}) /);
      if (sysM) prefixLen = sysM[0].length;
      else prefixLen = line.match(/^(\d{10}) /)[0].length;
    }
  }
  const restStr = line.slice(prefixLen);
  const rm = restStr.match(REST_RE);
  if (!rm) {
    malformedSkipped++;
    report.push([lineNo, 'MALFORMED', 'bad rest (no level/[service]/message)', line]);
    pendingError = null;
    continue;
  }
  const level = rm[1], service = rm[2], message = rm[3].trim();
  if (!LEVELS.includes(level)) {
    malformedSkipped++;
    report.push([lineNo, 'MALFORMED', `bad level "${level}"`, line]);
    pendingError = null;
    continue;
  }
  if (!SERVICES.includes(service)) {
    malformedSkipped++;
    report.push([lineNo, 'MALFORMED', `bad service "${service}"`, line]);
    pendingError = null;
    continue;
  }
  if (message.length === 0) {
    malformedSkipped++;
    report.push([lineNo, 'MALFORMED', 'empty message', line]);
    pendingError = null;
    continue;
  }

  // Valid entry
  if (seenLines.has(line)) {
    duplicatesRemoved++;
    report.push([lineNo, 'DUPLICATE', `copy of line ${firstLineOf.get(line)}`, line]);
    // duplicate is removed; it is not an entry, so the preceding ERROR entry is unchanged
    continue;
  }
  seenLines.add(line);
  firstLineOf.set(line, lineNo);

  const ev = {
    id: lineNo,
    timestamp: formatUtc(ts.utcMs),
    service,
    level,
    message,
    stack: null,
    source_line: lineNo,
  };
  events.push(ev);
  if (level === 'ERROR') {
    ev.stackLines = [];
    pendingError = ev;
    report.push([lineNo, 'ENTRY-ERROR', `-> new event`, line]);
  } else {
    pendingError = null;
    report.push([lineNo, `ENTRY-${level}`, `-> new event`, line]);
  }
}

// Finalize stacks
for (const ev of events) {
  if (ev.stackLines && ev.stackLines.length > 0) {
    ev.stack = ev.stackLines.join('\n');
  }
  delete ev.stackLines;
}

writeFileSync('output/events.json', JSON.stringify(events, null, 2) + '\n');

// Summary CSV
const countEvents = (svc, lvl) =>
  events.filter((e) => (svc === 'ALL' || e.service === svc) && (lvl === 'ALL' || e.level === lvl)).length;

const rows = [];
for (const s of SERVICES) for (const l of LEVELS) rows.push(`events,${s},${l},${countEvents(s, l)}`);
for (const l of LEVELS) rows.push(`events,ALL,${l},${countEvents('ALL', l)}`);
rows.push(`events,ALL,ALL,${events.length}`);
rows.push(`duplicates_removed,ALL,ALL,${duplicatesRemoved}`);
rows.push(`malformed_skipped,ALL,ALL,${malformedSkipped}`);
writeFileSync('output/summary.csv', 'metric,service,level,count\n' + rows.join('\n') + '\n');

// Print report for review
console.log(`TOTAL lines: ${lines.length}`);
console.log(`Events: ${events.length}`);
console.log(`Duplicates removed: ${duplicatesRemoved}`);
console.log(`Malformed skipped: ${malformedSkipped}`);
console.log('--- per-line classification ---');
for (const [ln, kind, detail, rawline] of report) {
  console.log(`${ln}\t${kind}\t${detail}\t${rawline}`);
}
