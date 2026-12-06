#!/usr/bin/env node
/**
 * parse.mjs — task 03-extraction: normalize input/server.log into
 * output/events.json + output/summary.csv per PROMPT.md.
 *
 * Rules implemented:
 *  - three timestamp formats (ISO w/ offset -> UTC, syslog assume 2026 UTC,
 *    10-digit epoch seconds UTC), strict calendar/clock validation
 *  - leading space/tab => continuation of the preceding ERROR entry
 *    (whitespace-only lines are NEVER continuations; they are malformed)
 *  - byte-identical replayed entry lines: keep first, count the rest
 *  - messages trimmed, single line; stacks = trimmed continuation lines
 *    joined with \n; null (never "") when absent
 *  - CSV: fixed 23-row layout, LF endings, single trailing newline
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

const daysInMonth = (y, m0) => new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2})/;
const SYSLOG_RE = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{2}) (\d{2}):(\d{2}):(\d{2})/;
const EPOCH_RE = /^(\d{10})(?!\d)/;
// remainder after the timestamp: single space, LEVEL, single space, [SERVICE], single space, message
const ENTRY_RE = /^ (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.*)$/;

/** Parse the timestamp prefix of a line. Returns { ms, rest } or null. */
function parseTimestamp(line) {
  let m = ISO_RE.exec(line);
  if (m) {
    const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4], m[5], m[6]].map(Number);
    const frac = m[7] === undefined ? 0 : Number(m[7]);
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo - 1)) return null;
    if (h > 23 || mi > 59 || s > 59) return null;
    let offsetMin = 0;
    if (m[8] !== 'Z') {
      const sign = m[8][0] === '-' ? -1 : 1;
      const oh = Number(m[8].slice(1, 3));
      const om = Number(m[8].slice(4, 6));
      if (oh > 23 || om > 59) return null;
      offsetMin = sign * (oh * 60 + om);
    }
    const ms = Date.UTC(y, mo - 1, d, h, mi, s, frac) - offsetMin * 60000;
    return { ms, rest: line.slice(m[0].length) };
  }
  m = SYSLOG_RE.exec(line);
  if (m) {
    const mo = MONTHS[m[1]];
    const [d, h, mi, s] = [m[2], m[3], m[4], m[5]].map(Number);
    if (d < 1 || d > daysInMonth(2026, mo)) return null;
    if (h > 23 || mi > 59 || s > 59) return null;
    return { ms: Date.UTC(2026, mo, d, h, mi, s, 0), rest: line.slice(m[0].length) };
  }
  m = EPOCH_RE.exec(line);
  if (m) {
    return { ms: Number(m[1]) * 1000, rest: line.slice(m[0].length) };
  }
  return null;
}

const toUtcIso = (ms) => new Date(ms).toISOString(); // YYYY-MM-DDTHH:mm:ss.sssZ

// ---------------------------------------------------------------- parse
const raw = readFileSync('input/server.log', 'utf8');
const lines = raw.split('\n');
if (lines.length > 0 && lines[lines.length - 1] === '' && raw.endsWith('\n')) lines.pop();

const events = [];
const seenEntryLines = new Set(); // byte-identical raw lines of VALID entries only
let duplicatesRemoved = 0;
let malformedSkipped = 0;
let continuationLines = 0;
let currentError = null; // most recent kept ERROR event, for stack attachment
const malformedDetail = [];
const duplicateDetail = [];

lines.forEach((line, idx) => {
  const lineNo = idx + 1;

  // blank / whitespace-only: never a continuation, always malformed
  if (/^\s*$/.test(line)) {
    malformedSkipped++;
    malformedDetail.push([lineNo, line]);
    return;
  }

  // continuation: first character is space or tab
  if (/^[ \t]/.test(line)) {
    if (currentError) {
      currentError._stackParts.push(line.trim());
      continuationLines++;
    } else {
      malformedSkipped++; // indented line with no preceding ERROR entry
      malformedDetail.push([lineNo, line]);
    }
    return;
  }

  // candidate entry line
  const ts = parseTimestamp(line);
  const em = ts && ENTRY_RE.exec(ts.rest);
  if (!ts || !em) {
    malformedSkipped++;
    malformedDetail.push([lineNo, line]);
    return;
  }
  const message = em[3].trim();
  if (message === '') {
    malformedSkipped++;
    malformedDetail.push([lineNo, line]);
    return;
  }

  // dedup: byte-identical raw entry line seen before -> drop this copy
  if (seenEntryLines.has(line)) {
    duplicatesRemoved++;
    duplicateDetail.push([lineNo, line]);
    return;
  }
  seenEntryLines.add(line);

  const level = em[1];
  const ev = {
    id: lineNo,
    timestamp: toUtcIso(ts.ms),
    service: em[2],
    level,
    message,
    stack: null,
    source_line: lineNo,
    _stackParts: [],
  };
  events.push(ev);
  currentError = level === 'ERROR' ? ev : null;
});

// finalize stacks, strip internal helper field
for (const ev of events) {
  ev.stack = ev._stackParts.length > 0 ? ev._stackParts.join('\n') : null;
  delete ev._stackParts;
}

// ---------------------------------------------------------------- CSV
const count = (svc, lvl) =>
  events.filter((e) => (svc === 'ALL' || e.service === svc) && (lvl === 'ALL' || e.level === lvl)).length;

const rows = ['metric,service,level,count'];
for (const s of SERVICES) for (const l of LEVELS) rows.push(`events,${s},${l},${count(s, l)}`);
for (const l of LEVELS) rows.push(`events,ALL,${l},${count('ALL', l)}`);
rows.push(`events,ALL,ALL,${events.length}`);
rows.push(`duplicates_removed,ALL,ALL,${duplicatesRemoved}`);
rows.push(`malformed_skipped,ALL,ALL,${malformedSkipped}`);

mkdirSync('output', { recursive: true });
writeFileSync('output/events.json', JSON.stringify(events, null, 2) + '\n', 'utf8');
writeFileSync('output/summary.csv', rows.join('\n') + '\n', 'utf8');

// ---------------------------------------------------------------- report
console.log(JSON.stringify({
  totalLines: lines.length,
  keptEvents: events.length,
  duplicatesRemoved,
  malformedSkipped,
  continuationLines,
  eventsWithStack: events.filter((e) => e.stack !== null).length,
  accountedFor: events.length + duplicatesRemoved + malformedSkipped + continuationLines,
}, null, 2));
console.log('malformed lines:', malformedDetail.map(([n, l]) => `${n}: ${JSON.stringify(l)}`).join('\n  '));
console.log('duplicate lines:', duplicateDetail.map(([n, l]) => `${n}: ${JSON.stringify(l)}`).join('\n  '));
