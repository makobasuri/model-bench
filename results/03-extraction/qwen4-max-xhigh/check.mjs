// Independent cross-check of output/ against input/.
// Timestamp conversion uses days-from-civil / civil-from-days integer arithmetic
// (no Date.UTC / toISOString), and stacks/messages/dedup are re-derived from raw lines.
import { readFileSync } from 'node:fs';

const raw = readFileSync('input/server.log', 'utf8');
const lines = raw.split('\n'); lines.pop(); // file ends with exactly one \n
const events = JSON.parse(readFileSync('output/events.json', 'utf8'));
const csv = readFileSync('output/summary.csv', 'utf8');
let fails = 0;
const fail = (m) => { fails++; console.log('FAIL:', m); };

// --- independent epoch <-> calendar arithmetic (Hinnant algorithms) ---
function daysFromCivil(y, m, d) { // m: 1-based
  y -= m <= 2 ? 1 : 0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}
function civilFromDays(z) {
  z += 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp + (mp < 10 ? 3 : -9);
  return [y + (m <= 2 ? 1 : 0), m, d];
}
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dim = (y, m1) => [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m1 - 1];

// returns { secs, ms, len } for the timestamp prefix, or null (invalid/absent)
function parseTs(line) {
  let m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2})/.exec(line);
  if (m) {
    const [Y, Mo, D, H, Mi, S] = m.slice(1, 7).map(Number);
    if (Mo < 1 || Mo > 12 || D < 1 || D > dim(Y, Mo) || H > 23 || Mi > 59 || S > 59) return null;
    let secs = daysFromCivil(Y, Mo, D) * 86400 + H * 3600 + Mi * 60 + S;
    if (m[8] !== 'Z') {
      const sign = m[8][0] === '-' ? -1 : 1;
      const oh = +m[8].slice(1, 3), om = +m[8].slice(4, 6);
      if (oh > 23 || om > 59) return null;
      secs -= sign * (oh * 3600 + om * 60);
    }
    return { secs, ms: m[7] ? +m[7] : 0, len: m[0].length };
  }
  m = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(line);
  if (m) {
    const Mo = MON.indexOf(m[1]) + 1, D = +m[2], H = +m[3], Mi = +m[4], S = +m[5];
    if (D < 1 || D > dim(2026, Mo) || H > 23 || Mi > 59 || S > 59) return null;
    return { secs: daysFromCivil(2026, Mo, D) * 86400 + H * 3600 + Mi * 60 + S, ms: 0, len: m[0].length };
  }
  m = /^(\d{10})(?!\d)/.exec(line);
  if (m) return { secs: +m[1], ms: 0, len: 10 };
  return null;
}
function fmt(secs, ms) {
  const days = Math.floor(secs / 86400);
  let rem = secs - days * 86400;
  const h = Math.floor(rem / 3600); rem -= h * 3600;
  const mi = Math.floor(rem / 60); const s = rem - mi * 60;
  const [Y, Mo, D] = civilFromDays(days);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Y, 4)}-${p(Mo)}-${p(D)}T${p(h)}:${p(mi)}:${p(s)}.${p(ms, 3)}Z`;
}

// --- rebuild expected events from raw lines ---
const expected = [];
const seen = new Set();
let dup = 0, mal = 0, cont = 0;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i], n = i + 1;
  if (line.trim() === '') { mal++; continue; }
  if (line[0] === ' ' || line[0] === '\t') { cont++; continue; } // all follow ERRORs in this log
  const t = parseTs(line);
  const em = t && /^ (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.*)$/.exec(line.slice(t.len));
  if (!t || !em || em[3].trim() === '') { mal++; continue; }
  if (seen.has(line)) { dup++; continue; }
  seen.add(line);
  expected.push({ id: n, timestamp: fmt(t.secs, t.ms), service: em[2], level: em[1], message: em[3].trim(), stack: null, source_line: n });
}
// attach stacks: scan forward from each kept ERROR line over continuation lines
for (const ev of expected) {
  if (ev.level !== 'ERROR') continue;
  const parts = [];
  for (let j = ev.source_line; j < lines.length; j++) { // lines[j] = line j+1
    const l = lines[j];
    if (l.trim() === '' || (l[0] !== ' ' && l[0] !== '\t')) break;
    parts.push(l.trim());
  }
  if (parts.length) ev.stack = parts.join('\n');
}

// --- compare events ---
if (events.length !== expected.length) fail(`event count ${events.length} != ${expected.length}`);
for (let i = 0; i < Math.min(events.length, expected.length); i++) {
  const a = events[i], b = expected[i];
  const keys = Object.keys(a);
  if (keys.length !== 7) fail(`event[${i}] has ${keys.length} keys: ${keys}`);
  for (const k of ['id', 'timestamp', 'service', 'level', 'message', 'stack', 'source_line']) {
    if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) fail(`event[${i}] line ${b.source_line} field ${k}: got ${JSON.stringify(a[k])} want ${JSON.stringify(b[k])}`);
  }
}

// --- CSV byte checks ---
if (csv.includes('\r') || csv.includes(' ') || csv.includes('"') || csv.charCodeAt(0) === 0xFEFF) fail('csv contains CR/space/quote/BOM');
if (!csv.endsWith('\n') || csv.endsWith('\n\n')) fail('csv trailing newline wrong');
const rows = csv.slice(0, -1).split('\n');
if (rows[0] !== 'metric,service,level,count') fail('csv header wrong');
if (rows.length !== 24) fail(`csv rows ${rows.length} != 24`);
const cnt = (s, l) => expected.filter((e) => (s === 'ALL' || e.service === s) && (l === 'ALL' || e.level === l)).length;
const want = [];
for (const s of ['api','auth','db','worker']) for (const l of ['DEBUG','INFO','WARN','ERROR']) want.push(`events,${s},${l},${cnt(s,l)}`);
for (const l of ['DEBUG','INFO','WARN','ERROR']) want.push(`events,ALL,${l},${cnt('ALL',l)}`);
want.push(`events,ALL,ALL,${expected.length}`, `duplicates_removed,ALL,ALL,${dup}`, `malformed_skipped,ALL,ALL,${mal}`);
rows.slice(1).forEach((r, i) => { if (r !== want[i]) fail(`csv row ${i + 2}: got "${r}" want "${want[i]}"`); });

// --- prompt's worked examples ---
const examples = [
  ['2026-12-01T00:30:00+01:00 INFO [api] x', '2026-11-30T23:30:00.000Z'],
  ['2026-11-30T22:14:05+02:00 INFO [auth] x', '2026-11-30T20:14:05.000Z'],
  ['1796063645 ERROR [api] x', '2026-11-30T18:34:05.000Z'],
  ['2026-11-30T22:14:05.123+01:00 INFO [api] x', '2026-11-30T21:14:05.123Z'],
  ['Nov 30 22:14:05 INFO [api] x', '2026-11-30T22:14:05.000Z'],
];
for (const [l, w] of examples) {
  const t = parseTs(l);
  const got = t ? fmt(t.secs, t.ms) : 'null';
  if (got !== w) fail(`example "${l}" -> ${got} != ${w}`);
}
// invalid clocks must be rejected
for (const l of ['2026-11-30T25:61:99+01:00 ERROR [api] x', '2026-02-30T10:00:00Z INFO [api] x', 'Nov 31 10:00:00 INFO [api] x']) {
  if (parseTs(l) !== null) fail(`invalid timestamp accepted: ${l}`);
}

console.log(fails === 0 ? `CROSS-CHECK OK (${expected.length} events, dup=${dup}, mal=${mal}, cont=${cont})` : `${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
