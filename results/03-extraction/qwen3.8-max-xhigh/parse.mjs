#!/usr/bin/env node
/**
 * parse.mjs — task 03-extraction: normalize input/server.log into
 * output/events.json + output/summary.csv per PROMPT.md.
 *
 * Rules implemented:
 *  - Entry line: <TIMESTAMP> <LEVEL> [<SERVICE>] <MESSAGE>, single-space separated.
 *    TIMESTAMP: ISO-8601 w/ offset (.sss optional), syslog "Mon DD HH:MM:SS" (year 2026, UTC),
 *    or epoch seconds (exactly 10 digits, UTC). All normalized to YYYY-MM-DDTHH:mm:ss.sssZ.
 *  - Lines starting with space/tab (and not whitespace-only) are continuation lines of the
 *    immediately preceding ERROR entry, even when they look like entries. Whitespace-only
 *    lines are NEVER continuations; they are malformed.
 *  - Malformed: blank/whitespace-only, garbage, truncated, unknown LEVEL/SERVICE, empty
 *    message, impossible calendar/clock values, orphan continuations. Skipped + counted.
 *  - Dedup: byte-identical raw entry lines; keep first, count removed copies.
 *  - message: everything after "[<SERVICE>] ", trimmed, single line.
 *  - stack: trimmed continuation lines joined with \n, or null.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const LOG_PATH = join(HERE, 'input', 'server.log');
const OUT_DIR = join(HERE, 'output');

const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

// Structural entry regex: timestamp (3 shapes), level token, [service] token, message.
// Syntactic match only; level/service membership and calendar validity checked after.
const ENTRY_RE =
  /^((?:\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2}))|(?:[A-Z][a-z]{2} \d{2} \d{2}:\d{2}:\d{2})|(?:(\d{10})(?!\d))) (\S+) \[([^\s\]]+)\] (.*)$/;

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-](\d{2}):(\d{2}))$/;
const SYSLOG_RE = /^([A-Z][a-z]{2}) (\d{2}) (\d{2}):(\d{2}):(\d{2})$/;

function daysInMonth(y, m0) { // m0: 0-based
  return new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();
}

/** Timestamp token -> epoch ms (UTC), or null if not a real calendar/clock value. */
function tsToMs(tok) {
  let m = ISO_RE.exec(tok);
  if (m) {
    const y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5], s = +m[6];
    const frac = m[7], off = m[8];
    if (mo < 1 || mo > 12) return null;
    if (d < 1 || d > daysInMonth(y, mo - 1)) return null;
    if (h > 23 || mi > 59 || s > 59) return null;
    let offMin = 0;
    if (off !== 'Z') {
      const oh = +m[9], om = +m[10];
      if (oh > 23 || om > 59) return null;
      offMin = (oh * 60 + om) * (off[0] === '-' ? -1 : 1);
    }
    return Date.UTC(y, mo - 1, d, h, mi, s, frac ? +frac : 0) - offMin * 60000;
  }
  m = SYSLOG_RE.exec(tok);
  if (m) {
    const mon = m[1];
    if (!Object.prototype.hasOwnProperty.call(MONTHS, mon)) return null;
    const mo0 = MONTHS[mon], d = +m[2], h = +m[3], mi = +m[4], s = +m[5];
    if (d < 1 || d > daysInMonth(2026, mo0)) return null; // year is assumed 2026
    if (h > 23 || mi > 59 || s > 59) return null;
    return Date.UTC(2026, mo0, d, h, mi, s, 0); // already UTC
  }
  if (/^\d{10}$/.test(tok)) return Number(tok) * 1000;
  return null;
}

/** epoch ms -> "YYYY-MM-DDTHH:mm:ss.sssZ" */
function fmtUtc(ms) {
  const d = new Date(ms);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return (
    `${p(d.getUTCFullYear(), 4)}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}` +
    `T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}.${p(d.getUTCMilliseconds(), 3)}Z`
  );
}

// Self-checks against the conversion examples given in the task statement.
const assert = (cond, msg) => { if (!cond) { console.error(`SELF-CHECK FAILED: ${msg}`); process.exit(1); } };
assert(fmtUtc(tsToMs('1796063645')) === '2026-11-30T18:34:05.000Z', 'epoch example');
assert(fmtUtc(tsToMs('2026-12-01T00:30:00+01:00')) === '2026-11-30T23:30:00.000Z', 'midnight step-back example');
assert(fmtUtc(tsToMs('2026-11-30T22:14:05+02:00')) === '2026-11-30T20:14:05.000Z', '+02:00 example');
assert(fmtUtc(tsToMs('2026-11-30T22:14:05.123+01:00')) === '2026-11-30T21:14:05.123Z', 'fractional example');
assert(fmtUtc(tsToMs('Nov 30 22:14:05')) === '2026-11-30T22:14:05.000Z', 'syslog example');
assert(tsToMs('2026-11-30T25:61:99+01:00') === null, 'invalid clock must be rejected');
assert(tsToMs('2026-02-30T00:00:00Z') === null, 'Feb 30 must be rejected');

/** Parse a raw entry line -> {ms, level, service, message} or null (malformed). */
function parseEntry(line) {
  const m = ENTRY_RE.exec(line);
  if (!m) return null;
  const [, tsTok, , level, service, messageRaw] = m;
  if (!LEVELS.includes(level)) return null;
  if (!SERVICES.includes(service)) return null;
  const message = messageRaw.trim();
  if (message.length === 0) return null;
  const ms = tsToMs(tsTok);
  if (ms === null) return null;
  return { ms, level, service, message };
}

// ------------------------------------------------------------------ main parse
const content = readFileSync(LOG_PATH, 'utf8');
assert(!content.includes('\r'), 'unexpected CR in log');
const lines = content.split('\n');
if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop(); // file ends with \n

const events = [];
const malformed = [];       // {line, reason, text}
const dupes = [];           // {line, first, text}
const continuations = [];   // {line, attachedTo}
const seen = new Map();     // raw entry line -> first line number
let pendingError = null;    // event currently accepting continuation lines

for (let i = 0; i < lines.length; i++) {
  const raw = lines[i];
  const no = i + 1;

  // Blank / whitespace-only: malformed, never a continuation, never deduped.
  if (raw.trim() === '') {
    malformed.push({ line: no, reason: 'blank-or-whitespace-only', text: raw });
    pendingError = null;
    continue;
  }
  // Continuation: first char is space or tab (and line is not whitespace-only).
  if (raw[0] === ' ' || raw[0] === '\t') {
    if (pendingError) {
      pendingError.stackLines.push(raw.trim());
      continuations.push({ line: no, attachedTo: pendingError.source_line });
    } else {
      malformed.push({ line: no, reason: 'orphan-continuation', text: raw });
    }
    continue;
  }
  // Candidate entry line.
  const parsed = parseEntry(raw);
  if (!parsed) {
    malformed.push({ line: no, reason: 'not-a-valid-entry', text: raw });
    pendingError = null;
    continue;
  }
  // Valid entry: byte-identical dedup, keep first occurrence only.
  if (seen.has(raw)) {
    dupes.push({ line: no, first: seen.get(raw), text: raw });
    pendingError = null;
    continue;
  }
  seen.set(raw, no);
  const ev = {
    id: no,
    timestamp: fmtUtc(parsed.ms),
    service: parsed.service,
    level: parsed.level,
    message: parsed.message,
    stackLines: [],
    source_line: no,
  };
  events.push(ev);
  pendingError = parsed.level === 'ERROR' ? ev : null;
}

// Sanity: every line is accounted for exactly once.
assert(
  events.length + dupes.length + malformed.length + continuations.length === lines.length,
  `line accounting: ${events.length}+${dupes.length}+${malformed.length}+${continuations.length} != ${lines.length}`
);

// ------------------------------------------------------------------- outputs
const outEvents = events.map((e) => ({
  id: e.id,
  timestamp: e.timestamp,
  service: e.service,
  level: e.level,
  message: e.message,
  stack: e.stackLines.length > 0 ? e.stackLines.join('\n') : null,
  source_line: e.source_line,
}));

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'events.json'), JSON.stringify(outEvents, null, 2) + '\n', 'utf8');

const countOf = (s, l) => outEvents.filter((e) => (s === 'ALL' || e.service === s) && (l === 'ALL' || e.level === l)).length;
const rows = ['metric,service,level,count'];
for (const s of SERVICES) for (const l of LEVELS) rows.push(`events,${s},${l},${countOf(s, l)}`);
for (const l of LEVELS) rows.push(`events,ALL,${l},${countOf('ALL', l)}`);
rows.push(`events,ALL,ALL,${outEvents.length}`);
rows.push(`duplicates_removed,ALL,ALL,${dupes.length}`);
rows.push(`malformed_skipped,ALL,ALL,${malformed.length}`);
writeFileSync(join(OUT_DIR, 'summary.csv'), rows.join('\n') + '\n', 'utf8');

// -------------------------------------------------------------------- audit
console.log(`total lines:        ${lines.length}`);
console.log(`events kept:        ${outEvents.length}`);
console.log(`duplicates removed: ${dupes.length}`);
console.log(`malformed skipped:  ${malformed.length}`);
console.log(`continuation lines: ${continuations.length}`);
console.log('\nmalformed lines:');
for (const m of malformed) console.log(`  L${m.line} [${m.reason}] ${JSON.stringify(m.text)}`);
console.log('\nduplicate lines (removed -> first occurrence):');
for (const d of dupes) console.log(`  L${d.line} -> L${d.first} ${JSON.stringify(d.text)}`);
console.log('\nstack blocks:');
for (const e of outEvents.filter((x) => x.stack !== null)) {
  console.log(`  entry L${e.source_line} (${e.service}/${e.level}): ${e.stack.split('\n').length} stack lines`);
}
console.log(`\nevents with stack: ${outEvents.filter((e) => e.stack !== null).length}`);
console.log(`ERROR events:      ${countOf('ALL', 'ERROR')}`);
