#!/usr/bin/env node
/**
 * generate.mjs — PRIVATE build script for task 03-extraction.
 *
 * Deterministically builds, from one canonical event list:
 *   1. ../input/server.log          (the messy log given to models)
 *   2. ./answer-key.json            (PRIVATE ground truth: events, counts, expected CSV)
 *
 * Ground truth is not eyeballed: the key is derived by construction AND the
 * rendered log is re-parsed by an independent reference parser implementing
 * the PROMPT.md spec; the two results must match exactly or the build fails.
 *
 * Run: node scoring/generate.mjs        (no arguments, no dependencies)
 * Seed is fixed; output is byte-reproducible.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const HERE = dirname(fileURLToPath(import.meta.url)); // .../03-extraction/scoring
const TASK = dirname(HERE); // .../03-extraction

// ---------------------------------------------------------------------------
// Constants shared with PROMPT.md / validate.mjs / score.mjs
// ---------------------------------------------------------------------------
const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_IDX = Object.fromEntries(MONTHS.map((m, i) => [m, i]));
const ASSUMED_SYSLOG_YEAR = 2026;

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32) — deterministic filler content
// ---------------------------------------------------------------------------
const SEED = 20261130;
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED);
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function wpick(pairs) { // [[value, weight], ...]
  let r = rnd(), acc = 0;
  for (const [v, w] of pairs) { acc += w; if (r < acc) return v; }
  return pairs[pairs.length - 1][0];
}
const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(rnd() * 16)]).join('');

// ---------------------------------------------------------------------------
// Timestamp rendering helpers (canonical UTC ms -> log text)
// ---------------------------------------------------------------------------
const pad2 = (n) => String(n).padStart(2, '0');
const pad3 = (n) => String(n).padStart(3, '0');
const OFFSET_STR = { 'iso+1': '+01:00', 'iso+2': '+02:00', isoZ: 'Z' };
const OFFSET_MIN = { 'iso+1': 60, 'iso+2': 120, isoZ: 0 };

function renderTimestamp(fmt, utcMs, opts = {}) {
  if (fmt === 'syslog') {
    const d = new Date(utcMs);
    return `${MONTHS[d.getUTCMonth()]} ${pad2(d.getUTCDate())} ` +
      `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
  }
  if (fmt === 'epoch') return String(Math.floor(utcMs / 1000));
  // ISO 8601 variants
  const offMin = OFFSET_MIN[fmt];
  const wall = new Date(utcMs + offMin * 60000);
  const base = wall.toISOString().slice(0, 19);
  const ms = utcMs % 1000;
  let frac = '';
  if (ms !== 0) frac = '.' + pad3(ms);
  else if (opts.forceZeroFrac) frac = '.000';
  return base + frac + OFFSET_STR[fmt];
}

// ---------------------------------------------------------------------------
// Reference parser — independent implementation of the PROMPT.md rules.
// Used to re-derive the answer key from the rendered bytes (must match the
// constructed key exactly).
// ---------------------------------------------------------------------------
const RE_ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2}) (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.+)$/;
const RE_SYSLOG = /^([A-Z][a-z]{2}) (\d{2}) (\d{2}):(\d{2}):(\d{2}) (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.+)$/;
const RE_EPOCH = /^(\d{10}) (DEBUG|INFO|WARN|ERROR) \[(api|auth|db|worker)\] (.+)$/;

function daysInMonth(year, monthIdx) { return new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate(); }
const hmsOk = (h, m, s) => h <= 23 && m <= 59 && s <= 59;

function parseEntry(line) {
  let m;
  if ((m = RE_ISO.exec(line))) {
    const [, Y, Mo, D, h, mi, s, ms, off, lvl, svc, msg] = m;
    const y = +Y, mo = +Mo, d = +D;
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo - 1)) return null;
    if (!hmsOk(+h, +mi, +s)) return null;
    let offMin = 0;
    if (off !== 'Z') {
      const sign = off[0] === '+' ? 1 : -1;
      const oh = +off.slice(1, 3), om = +off.slice(4, 6);
      if (oh > 23 || om > 59) return null;
      offMin = sign * (oh * 60 + om);
    }
    const utcMs = Date.UTC(y, mo - 1, d, +h, +mi, +s, ms ? +ms : 0) - offMin * 60000;
    return { utcMs, level: lvl, service: svc, message: msg.trim() };
  }
  if ((m = RE_SYSLOG.exec(line))) {
    const [, mon, D, h, mi, s, lvl, svc, msg] = m;
    if (!(mon in MONTH_IDX)) return null;
    const mo = MONTH_IDX[mon], d = +D;
    if (d < 1 || d > daysInMonth(ASSUMED_SYSLOG_YEAR, mo)) return null;
    if (!hmsOk(+h, +mi, +s)) return null;
    return { utcMs: Date.UTC(ASSUMED_SYSLOG_YEAR, mo, d, +h, +mi, +s), level: lvl, service: svc, message: msg.trim() };
  }
  if ((m = RE_EPOCH.exec(line))) {
    return { utcMs: +m[1] * 1000, level: m[2], service: m[3], message: m[4].trim() };
  }
  return null;
}

function referenceParse(text) {
  const lines = text.split('\n');
  assert.equal(lines[lines.length - 1], '', 'log must end with trailing newline');
  lines.pop();
  const events = [];
  const seen = new Set();
  let duplicates_removed = 0, malformed_skipped = 0, continuation_lines = 0, entry_lines = 0;
  let open = null; // { ev, stack: [rawContinuationLines] } for ERROR blocks
  const close = () => {
    if (!open) return;
    if (open.stack.length) open.ev.stack = open.stack.map((x) => x.trim()).join('\n');
    events.push(open.ev);
    open = null;
  };
  lines.forEach((line, i) => {
    const no = i + 1;
    if (/^\s*$/.test(line)) { close(); malformed_skipped++; return; } // blank/whitespace-only: never a continuation
    if (/^[ \t]/.test(line)) {
      if (open) { open.stack.push(line); continuation_lines++; return; }
      malformed_skipped++; return; // orphan continuation (must not occur in this log)
    }
    close();
    const p = parseEntry(line);
    if (!p) { malformed_skipped++; return; }
    entry_lines++;
    if (seen.has(line)) { duplicates_removed++; return; } // exact duplicate: keep FIRST
    seen.add(line);
    const ev = {
      id: no,
      timestamp: new Date(p.utcMs).toISOString(),
      service: p.service,
      level: p.level,
      message: p.message,
      stack: null,
      source_line: no,
    };
    if (p.level === 'ERROR') open = { ev, stack: [] };
    else events.push(ev);
  });
  close();
  return { events, duplicates_removed, malformed_skipped, total_lines: lines.length, entry_lines, continuation_lines };
}

// ---------------------------------------------------------------------------
// Canonical story data
// ---------------------------------------------------------------------------
const U = (...a) => Date.UTC(2026, 10, 30, ...a); // Nov 30 2026 UTC
const UD = (...a) => Date.UTC(2026, 11, 1, ...a); // Dec 1 2026 UTC
const T0 = U(19, 0, 0);       // log starts 2026-11-30T19:00:00Z
const TEND = UD(3, 20, 0);    // filler generation stops 2026-12-01T03:20:00Z

// Hero events: explicit, hand-placed edge cases. `stack` entries are the RAW
// rendered continuation lines (indentation included); the key stores them
// trimmed and joined with \n.
const heroes = [
  { utc: U(19, 0, 1), fmt: 'iso+1', service: 'api', level: 'INFO', message: 'service api started version=4.18.2 pid=2210' },
  { utc: U(19, 25, 30), fmt: 'epoch', service: 'api', level: 'INFO', message: 'GET /healthz 200 1ms', dup: 9 },
  { utc: U(19, 52, 6), fmt: 'epoch', service: 'api', level: 'DEBUG', message: 'keepalive ping rtt_us=412', dup: 16 },
  // DST-ish pair: identical wall clock 22:14:05 at +02:00 and +01:00 -> different UTC instants
  { utc: U(20, 14, 5), fmt: 'iso+2', service: 'auth', level: 'INFO', message: 'session opened user=ana sid=77a1' },
  { utc: U(20, 40, 12), fmt: 'syslog', service: 'api', level: 'INFO', message: 'forwarding slow query report to [db] team channel' },
  { utc: U(21, 7, 44), fmt: 'syslog', service: 'db', level: 'INFO', message: 'query completed table=sessions rows=1 duration_ms=3', dup: 14 },
  { utc: U(21, 14, 5), fmt: 'iso+1', service: 'api', level: 'INFO', message: 'GET /v1/orders/8841 200 88ms' },
  { utc: U(21, 36, 18), fmt: 'iso+1', service: 'auth', level: 'WARN', message: 'login failed user=jon reason=bad_password attempts=3', dup: 20 },
  { utc: U(21, 58, 41), fmt: 'iso+1', service: 'auth', level: 'ERROR', message: 'invalid signing key id=9f3a; rejecting token' },
  { utc: U(22, 6, 33), fmt: 'iso+2', service: 'api', level: 'ERROR', message: 'unhandled rejection in metrics pipeline' },
  // midnight-crossing local dates (+02:00): 2026-12-01T00:15:00.500+02:00 -> 2026-11-30T22:15:00.500Z
  { utc: U(22, 15, 0, 500), fmt: 'iso+2', service: 'auth', level: 'WARN', message: 'token refresh slow user=mei elapsed_ms=1500' },
  { utc: U(22, 49, 10), fmt: 'epoch', service: 'worker', level: 'INFO', message: 'heartbeat ok pid=4412 queue_depth=0', dup: 7 },
  { utc: U(23, 11, 52), fmt: 'iso+2', service: 'api', level: 'INFO', message: 'GET /v1/inventory 200 41ms', dup: 6 },
  // db pool exhaustion: stack contains a tricky continuation that looks like a full ISO log entry
  { utc: U(23, 20, 11), fmt: 'iso+1', service: 'db', level: 'ERROR', message: 'connection pool exhausted; query aborted after 5000ms', stack: [
      '    at Pool.acquire (/opt/app/db/pool.js:143:11)',
      '    at QueryRunner.exec (/opt/app/db/runner.js:88:5)',
      '    Caused by: TimeoutError: no connection available within 5000ms',
      '    at ConnectionFactory.timeout (/opt/app/db/factory.js:31:9)',
      '    2026-12-01T00:20:09+01:00 ERROR [db] pool stats at abort: active=50 idle=0 waiting=17',
    ] },
  // midnight-crossing (+01:00): 2026-12-01T00:30:00+01:00 -> 2026-11-30T23:30:00.000Z (UTC date steps BACK)
  { utc: U(23, 30, 0), fmt: 'iso+1', service: 'api', level: 'INFO', message: 'checkout batch accepted orders=17' },
  { utc: U(23, 44, 17), fmt: 'iso+2', service: 'api', level: 'ERROR', message: 'TLS handshake failed for client 10.2.7.19: certificate expired', stack: [
      '    at TLSSocket.onVerifyError (/opt/app/api/tls.js:38:14)',
      '    at emitErrorNT (node:internal/streams/destroy:12:41)',
    ] },
  // .999 ms just before UTC midnight
  { utc: U(23, 59, 58, 999), fmt: 'iso+1', service: 'api', level: 'ERROR', message: 'request aborted: client disconnected mid-stream', stack: [
      '    at AbortController.abort (node:internal/abort_controller:123:5)',
      '    at StreamHandler.pipe (/opt/app/api/stream.js:45:11)',
    ] },
  { utc: UD(0, 5, 0), fmt: 'syslog', service: 'db', level: 'INFO', message: 'nightly vacuum started table=orders' },
  { utc: UD(0, 12, 36), fmt: 'syslog', service: 'db', level: 'WARN', message: 'replication lag seconds=7', dup: 11 },
  { utc: UD(0, 22, 5), fmt: 'iso+1', service: 'api', level: 'ERROR', message: 'POST /v1/checkout 502 upstream timeout after 30000ms', stack: [
      '    at UpstreamClient.request (/opt/app/api/http.js:210:15)',
      '    at checkoutHandler (/opt/app/api/routes/checkout.js:57:22)',
      '    Caused by: FetchError: connect ETIMEDOUT 10.8.0.21:8443',
      '    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1555:16)',
    ] },
  { utc: UD(0, 33, 27), fmt: 'epoch', service: 'worker', level: 'ERROR', message: 'dead-letter queue full; dropping job 4502' },
  // python-style traceback; tricky syslog-looking continuation inside the stack
  { utc: UD(0, 41, 52), fmt: 'epoch', service: 'worker', level: 'ERROR', message: 'job 4471 failed after 5 attempts; moving to dead-letter queue', stack: [
      '    Traceback (most recent call last):',
      '      File "/srv/worker/jobs.py", line 88, in run_job',
      '        result = handler(payload)',
      '      File "/srv/worker/handlers/email.py", line 34, in send',
      '        raise SMTPTimeoutError("relay did not answer")',
      '    Caused by: SMTPTimeoutError: relay did not answer',
      '    Dec 01 00:41:50 mail-relay-2 postfix/smtp[921]: connect timeout to 10.8.0.31:25',
    ] },
  { utc: UD(0, 47, 58), fmt: 'epoch', service: 'worker', level: 'WARN', message: 'retry scheduled id=4472 attempt=2 of 5', dup: 5 },
  { utc: UD(0, 49, 3), fmt: 'syslog', service: 'db', level: 'ERROR', message: 'disk write failed on wal segment 0000000A0000B31C', stack: [
      '    at WalWriter.flush (/opt/app/db/wal.js:202:11)',
      '    at FsSyncBarrier.wait (/opt/app/db/sync.js:57:7)',
      '    Caused by: EIO: i/o error, write',
    ] },
  // tricky epoch-looking continuation; value filled at build time (event's own epoch second)
  { utc: UD(0, 55, 30, 250), fmt: 'iso+2', service: 'auth', level: 'ERROR', message: 'signing key rotation failed; fallback key in use', stack: [
      '    at KeyStore.rotate (/opt/app/auth/keystore.js:74:13)',
      '    at Object.<anonymous> (/opt/app/auth/index.js:12:9)',
      '    Caused by: Error: KMS request denied (access key expired)',
      '    at KmsClient.sign (/opt/app/auth/kms.js:101:11)',
      { epochEcho: '    {EPOCH} collector: buffered 3 lines during kms outage' },
    ] },
  { utc: UD(1, 5, 44), fmt: 'syslog', service: 'db', level: 'ERROR', message: 'deadlock detected; transaction 4418 rolled back', stack: [
      '    at LockManager.acquire (/opt/app/db/locks.js:59:17)',
      '    at Transaction.commit (/opt/app/db/txn.js:120:5)',
      '    Caused by: DeadlockError: cycle between txn 4417 and txn 4418 on table orders',
    ] },
  // TAB-indented stack lines
  { utc: UD(1, 12, 9), fmt: 'epoch', service: 'worker', level: 'ERROR', message: 'worker process 4412 terminated by OOM killer; restarting', stack: [
      '\tat Supervisor.restart (/srv/worker/supervisor.js:66:3)',
      '\tat process.emit (node:events:518:28)',
      '\tCaused by: SignalError: process 4412 killed with SIGKILL (oom)',
    ] },
  { utc: UD(1, 20, 15), fmt: 'syslog', service: 'db', level: 'ERROR', message: 'replication stopped: source unreachable' },
  { utc: UD(1, 47, 33), fmt: 'iso+1', service: 'worker', level: 'ERROR', message: 'redis broker connection reset; reconnecting', stack: [
      '    at RedisClient.connect (/srv/worker/broker.js:29:13)',
      '    at Socket.<anonymous> (/srv/worker/broker.js:44:9)',
      '    Dec 01 01:47:31 cache-1 redis[884]: Client connection closed',
    ] },
  { utc: UD(1, 58, 2), fmt: 'isoZ', service: 'auth', level: 'ERROR', message: 'LDAP upstream unreachable; local cache in effect' },
  { utc: UD(3, 19, 55), fmt: 'epoch', service: 'worker', level: 'INFO', message: 'queue email drained depth=0' },
];

// ---------------------------------------------------------------------------
// Filler content pools (never produce stack traces; never collide with hero
// strings by construction — parameter ranges are disjoint where needed)
// ---------------------------------------------------------------------------
const USERS = ['ana', 'jon', 'mei', 'priya', 'tomas', 'lena', 'kwame', 'sofia'];
const IPS = ['10.2.3.44', '10.2.7.19', '192.168.40.5', '172.16.9.3', '10.8.0.21', '10.8.0.44'];
const PATHS = ['/v1/orders', '/v1/orders/8841', '/v1/checkout', '/v1/users/me', '/v1/inventory', '/healthz', '/v1/payments', '/v1/search?q=laptop'];
const TABLES = ['orders', 'sessions', 'users', 'inventory', 'payments', 'audit_log'];
const QUEUES = ['email', 'reports', 'webhooks', 'thumbnails'];
const jid = () => ri(4500, 4699);

const POOL = {
  api: {
    DEBUG: [
      () => `keepalive ping rtt_us=${ri(200, 900)}`,
      () => `route cache hit path=${pick(PATHS)}`,
      () => `tls session reused id=${hex(8)}`,
    ],
    INFO: [
      () => `GET ${pick(PATHS)} 200 ${ri(5, 180)}ms`,
      () => `POST ${pick(PATHS)} 201 ${ri(20, 300)}ms`,
      () => `request id=${ri(8000, 8999)} path=${pick(PATHS)} latency_ms=${ri(40, 900)}`,
      () => `health check ok uptime_s=${ri(20000, 90000)}`,
      () => `cache warmup completed keys=${ri(100, 900)} took_ms=${ri(50, 400)}`,
    ],
    WARN: [
      () => `upstream latency elevated path=${pick(PATHS)} p99_ms=${ri(900, 4000)}`,
      () => `rate limit near threshold client=${pick(IPS)} remaining=${ri(1, 9)}`,
      () => `retrying upstream request path=${pick(PATHS)} attempt=${ri(1, 3)}`,
      () => `slow response path=${pick(PATHS)} duration_ms=${ri(1500, 9000)}`,
      () => `circuit breaker half-open upstream=${pick(IPS)}`,
    ],
    ERROR: [
      () => `upstream ${pick(IPS)} refused connection; circuit breaker opened`,
      () => `request size exceeded limit client=${pick(IPS)} bytes=${ri(5300000, 9900000)}`,
    ],
  },
  auth: {
    // NOTE: auth never emits DEBUG (production config) -> zero-count CSV row
    DEBUG: [],
    INFO: [
      () => `login success user=${pick(USERS)} method=password ip=${pick(IPS)}`,
      () => `session opened user=${pick(USERS)} sid=${hex(4)}`,
      () => `token refresh user=${pick(USERS)} ttl=3600`,
      () => `logout user=${pick(USERS)} sid=${hex(4)}`,
      () => `mfa challenge passed user=${pick(USERS)} method=totp`,
    ],
    WARN: [
      () => `login failed user=${pick(USERS)} reason=${pick(['bad_password', 'expired_password'])} attempts=${ri(4, 8)}`,
      () => `JWT signature mismatch kid=${hex(4)} ip=${pick(IPS)}`,
      () => `token expiring within 60s user=${pick(USERS)}`,
      () => `suspicious login pattern user=${pick(USERS)} country=${pick(['NL', 'DE', 'BR', 'IN'])}`,
      () => `account temporarily locked user=${pick(USERS)} window_s=900`,
    ],
    ERROR: [
      () => `password hash mismatch for user=${pick(USERS)}; forcing reset`,
      () => `session store write failed sid=${hex(4)}`,
    ],
  },
  db: {
    DEBUG: [
      () => `query plan cached stmt=${hex(6)}`,
      () => `buffer pool hit ratio=${(0.9 + rnd() / 10).toFixed(3)}`,
    ],
    INFO: [
      () => `query completed table=${pick(TABLES)} rows=${ri(1, 400)} duration_ms=${ri(2, 180)}`,
      () => `connection pool stats active=${ri(4, 30)} idle=${ri(2, 20)}`,
      () => `checkpoint completed wal_mb=${ri(8, 240)}`,
      () => `index rebuild finished table=${pick(TABLES)} took_ms=${ri(900, 9000)}`,
    ],
    WARN: [
      () => `replication lag seconds=${ri(8, 40)}`,
      () => `connection pool high water active=${ri(35, 49)} idle=${ri(0, 3)}`,
      () => `slow query duration_ms=${ri(1200, 9000)} table=${pick(TABLES)}`,
      () => `autovacuum behind on table=${pick(TABLES)}`,
    ],
    ERROR: [
      () => `constraint violation on insert table=${pick(TABLES)} key=${hex(6)}`,
      () => `connection reset by peer fd=${ri(30, 240)}`,
    ],
  },
  worker: {
    DEBUG: [
      () => `scheduler tick next_fire_in_ms=${ri(50, 5000)}`,
      () => `gc pause ms=${ri(3, 90)}`,
    ],
    INFO: [
      () => `job enqueued id=${jid()} queue=${pick(QUEUES)}`,
      () => `job completed id=${jid()} duration_ms=${ri(50, 4000)}`,
      () => `heartbeat ok pid=4412 queue_depth=${ri(1, 40)}`,
      () => `queue ${pick(QUEUES)} batch flushed size=${ri(5, 120)}`,
    ],
    WARN: [
      () => `retry scheduled id=${jid()} attempt=${ri(2, 4)} of 5`,
      () => `queue depth=${ri(80, 400)} lagging=true`,
      () => `job ${jid()} exceeded soft time limit`,
    ],
    ERROR: [
      () => `job ${jid()} exceeded hard time limit; killed`,
      () => `payload decode failed for job ${jid()}: invalid json at offset ${ri(10, 900)}`,
    ],
  },
};

// Per-phase tuning: [deltaRangeSec, levelMix, serviceMix]
const PHASES = [
  { until: U(21, 0, 0), delta: [140, 420], level: { DEBUG: .25, INFO: .55, WARN: .17, ERROR: .03 }, svc: { api: .3, auth: .2, db: .3, worker: .2 } },
  { until: U(22, 30, 0), delta: [110, 380], level: { DEBUG: .12, INFO: .50, WARN: .30, ERROR: .08 }, svc: { api: .25, auth: .35, db: .2, worker: .2 } },
  { until: UD(0, 0, 0), delta: [80, 300], level: { DEBUG: .08, INFO: .42, WARN: .35, ERROR: .15 }, svc: { api: .3, auth: .15, db: .35, worker: .2 } },
  { until: UD(1, 0, 0), delta: [45, 180], level: { DEBUG: .03, INFO: .30, WARN: .37, ERROR: .30 }, svc: { api: .3, auth: .15, db: .25, worker: .3 } },
  { until: UD(2, 0, 0), delta: [70, 260], level: { DEBUG: .08, INFO: .47, WARN: .32, ERROR: .13 }, svc: { api: .25, auth: .2, db: .3, worker: .25 } },
  { until: Infinity, delta: [120, 400], level: { DEBUG: .22, INFO: .58, WARN: .17, ERROR: .03 }, svc: { api: .25, auth: .25, db: .25, worker: .25 } },
];
const FMT_WEIGHTS = {
  api: [['iso+1', .50], ['syslog', .20], ['epoch', .20], ['isoZ', .05], ['iso+2', .05]],
  auth: [['iso+2', .55], ['iso+1', .20], ['syslog', .10], ['epoch', .10], ['isoZ', .05]],
  db: [['syslog', .50], ['epoch', .20], ['iso+1', .15], ['iso+2', .10], ['isoZ', .05]],
  worker: [['epoch', .55], ['syslog', .15], ['iso+1', .15], ['iso+2', .10], ['isoZ', .05]],
};
function phaseOf(t) { return PHASES.find((p) => t < p.until); }

function weightedKey(mix) { return wpick(Object.entries(mix)); }

function makeFiller(t) {
  const ph = phaseOf(t);
  const service = weightedKey(ph.svc);
  let level = weightedKey(ph.level);
  if (service === 'auth' && level === 'DEBUG') level = 'INFO'; // auth has no DEBUG
  const templates = POOL[service][level];
  if (!templates.length) return null;
  const message = pick(templates)();
  const fmt = wpick(FMT_WEIGHTS[service]);
  // second-granularity formats cannot carry sub-second precision
  const ms = fmt.startsWith('iso') && rnd() < 0.2 ? ri(1, 999) : 0;
  return { utc: t + ms, fmt, service, level, message, forceZeroFrac: fmt.startsWith('iso') && ms === 0 && rnd() < 0.2 };
}

// ---------------------------------------------------------------------------
// Build the canonical event list (heroes + fillers, UTC-sorted)
// ---------------------------------------------------------------------------
function buildEvents() {
  const hs = [...heroes].sort((a, b) => a.utc - b.utc);
  const out = [];
  let t = T0, hi = 0;
  const advancePastHero = (hero) => { t = Math.ceil(hero.utc / 1000) * 1000 + ri(25, 90) * 1000; };
  while (t < TEND || hi < hs.length) {
    const nextHero = hs[hi];
    if (nextHero && t >= nextHero.utc) { out.push(nextHero); hi++; advancePastHero(nextHero); continue; }
    const ph = phaseOf(t);
    const deltaMs = ri(ph.delta[0], ph.delta[1]) * 1000;
    if (nextHero && t + deltaMs >= nextHero.utc) { out.push(nextHero); hi++; advancePastHero(nextHero); continue; }
    if (t >= TEND) break;
    const f = makeFiller(t);
    if (f) out.push(f);
    t += deltaMs;
  }
  assert.equal(hi, hs.length, 'all heroes emitted within the time window');
  for (let i = 1; i < out.length; i++) assert.ok(out[i].utc > out[i - 1].utc, `canonical events strictly UTC-ascending at #${i}`);
  // deterministic trailing-whitespace cases (message must be trimmed by parsers)
  const fillerIdxs = out.map((e, i) => (heroes.includes(e) ? -1 : i)).filter((i) => i >= 0);
  for (const k of [0.07, 0.45, 0.8]) {
    const ev = out[fillerIdxs[Math.floor(k * fillerIdxs.length)]];
    ev.trailing = '  ';
  }
  return out;
}

// ---------------------------------------------------------------------------
// Render blocks -> lines. A block = one entry line (+ its continuation lines)
// or one malformed line. Duplicates are extra single-line blocks.
// ---------------------------------------------------------------------------
function entryLine(ev) {
  const ts = renderTimestamp(ev.fmt, ev.utc, { forceZeroFrac: ev.forceZeroFrac });
  return `${ts} ${ev.level} [${ev.service}] ${ev.message}${ev.trailing || ''}`;
}
function stackLines(ev) {
  return (ev.stack || []).map((l) => (typeof l === 'string' ? l : l.epochEcho.replace('{EPOCH}', String(Math.floor(ev.utc / 1000)))));
}

// Malformed lines (10 total, incl. 3 blank/whitespace-only)
const MALFORMED = {
  blank1: '',
  blank2: '',
  wsOnly: '   ',
  garbage: '???????##@@@::: corrupted collector buffer :::',
  rotated: '--- log rotated at 2026-12-01T00:00:00Z ---',
  truncNoMsg: '2026-12-01T03:11:07+01:00 ERROR [db]',
  truncNoSvc: 'Nov 30 23:04:11 INFO',
  truncBareEpoch: '1796155200',
  noTimestamp: 'ERROR [worker] job 4560 crashed with signal 9',
  badClock: '2026-11-30T25:61:99+01:00 ERROR [api] clock drift detected',
  segfault: 'segfault at 0000000000 rip 00007ffd2b3c1a55 error 14 in node[400000+abc000]',
};

function assemble(events) {
  // 1. entry blocks
  const blocks = events.map((ev) => ({ kind: 'entry', ev, lines: [entryLine(ev), ...stackLines(ev)] }));
  // 2. malformed at scripted block positions (applied descending)
  const heroIdx = (msg) => blocks.findIndex((b) => b.kind === 'entry' && b.ev.message === msg);
  const at = (frac) => Math.min(blocks.length - 2, Math.max(1, Math.round(frac * (blocks.length - 1))));
  // 11 malformed lines (within the 8-12 the task allows), spread through the file.
  // The whitespace-only line sits immediately after a full stack block: it must
  // NOT be treated as a continuation, and must close the stack.
  const malPlacements = [
    { after: at(0.03), raw: MALFORMED.blank1 },
    { after: at(0.11), raw: MALFORMED.garbage },
    { after: at(0.21), raw: MALFORMED.truncNoSvc },
    { after: at(0.32), raw: MALFORMED.blank2 },
    { after: at(0.44), raw: MALFORMED.segfault },
    { after: heroIdx('connection pool exhausted; query aborted after 5000ms'), raw: MALFORMED.wsOnly },
    { after: at(0.63), raw: MALFORMED.truncBareEpoch },
    { after: at(0.72), raw: MALFORMED.rotated },
    { after: at(0.81), raw: MALFORMED.truncNoMsg },
    { after: at(0.90), raw: MALFORMED.badClock },
    { after: at(0.97), raw: MALFORMED.noTimestamp },
  ];
  const seenAfter = new Set();
  for (const p of malPlacements) assert.ok(!seenAfter.has(p.after) && seenAfter.add(p.after), 'malformed placements distinct');
  for (const p of malPlacements) {
    assert.ok(p.after >= 0 && p.after < blocks.length, `malformed placement in range: ${JSON.stringify(p.raw)}`);
  }
  for (const p of [...malPlacements].sort((a, b) => b.after - a.after)) {
    blocks.splice(p.after + 1, 0, { kind: 'malformed', lines: [p.raw] });
  }
  // 3. duplicate copies (byte-identical clones of chosen entry lines)
  const dupOps = [];
  events.forEach((ev, i) => {
    if (!ev.dup) return;
    const srcIdx = blocks.findIndex((b) => b.kind === 'entry' && b.ev === ev);
    assert.ok(srcIdx >= 0, 'dup source found');
    dupOps.push({ at: Math.min(srcIdx + ev.dup, blocks.length - 1), line: entryLine(ev) });
  });
  assert.equal(dupOps.length, 8, 'exactly 8 duplicate copies');
  for (const op of [...dupOps].sort((a, b) => b.at - a.at)) {
    blocks.splice(op.at + 1, 0, { kind: 'dup', lines: [op.line] });
  }
  return blocks;
}

// ---------------------------------------------------------------------------
// Expected CSV (byte-exact ground truth for summary.csv)
// ---------------------------------------------------------------------------
function buildCsv(events, dup, mal) {
  const rows = ['metric,service,level,count'];
  const cnt = (s, l) => events.filter((e) => (s === 'ALL' || e.service === s) && (l === 'ALL' || e.level === l)).length;
  for (const s of SERVICES) for (const l of LEVELS) rows.push(`events,${s},${l},${cnt(s, l)}`);
  for (const l of LEVELS) rows.push(`events,ALL,${l},${cnt('ALL', l)}`);
  rows.push(`events,ALL,ALL,${events.length}`);
  rows.push(`duplicates_removed,ALL,ALL,${dup}`);
  rows.push(`malformed_skipped,ALL,ALL,${mal}`);
  return rows.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// Main build
// ---------------------------------------------------------------------------
const events = buildEvents();
const blocks = assemble(events);
const lines = blocks.flatMap((b) => b.lines);
const logText = lines.join('\n') + '\n';

// Constructed key (by construction) — one event per surviving entry block,
// in file order, with real line numbers.
const constructed = [];
{
  let lineNo = 0;
  for (const b of blocks) {
    const first = lineNo + 1;
    lineNo += b.lines.length;
    if (b.kind !== 'entry') continue;
    const ev = b.ev;
    constructed.push({
      id: first,
      timestamp: new Date(ev.utc).toISOString(),
      service: ev.service,
      level: ev.level,
      message: ev.message, // stored trimmed already
      stack: ev.stack ? stackLines(ev).map((l) => l.trim()).join('\n') : null,
      source_line: first,
    });
  }
  assert.equal(lineNo, lines.length);
}

// Independent re-derivation from rendered bytes
const parsed = referenceParse(logText);

// --- assertions: constructed key === parsed key -----------------------------
assert.equal(parsed.events.length, constructed.length, 'event count matches');
for (let i = 0; i < constructed.length; i++) {
  const a = constructed[i], b = parsed.events[i];
  for (const f of ['id', 'timestamp', 'service', 'level', 'message', 'stack', 'source_line']) {
    assert.deepEqual(b[f], a[f], `event #${i} (line ${a.source_line}) field "${f}": parsed=${JSON.stringify(b[f])} constructed=${JSON.stringify(a[f])}`);
  }
  assert.deepEqual(Object.keys(b), Object.keys(a), `event #${i} key order`);
}

// --- assertions: required edge-case census ----------------------------------
assert.equal(parsed.duplicates_removed, 8, 'duplicates_removed == 8');
assert.equal(parsed.malformed_skipped, 11, 'malformed_skipped == 11');
assert.equal(parsed.entry_lines - parsed.duplicates_removed, constructed.length, 'first-occurrence entries == events');
assert.ok(lines.length >= 200 && lines.length <= 260, `total lines in [200,260]: ${lines.length}`);
assert.ok(constructed.length >= 140 && constructed.length <= 210, `events in [140,210]: ${constructed.length}`);

const cntOf = (s, l) => constructed.filter((e) => e.service === s && e.level === l).length;
assert.equal(cntOf('auth', 'DEBUG'), 0, 'auth DEBUG must be zero (zero-count CSV row test)');
for (const s of SERVICES) for (const l of LEVELS) {
  if (s === 'auth' && l === 'DEBUG') continue;
  assert.ok(cntOf(s, l) >= 1, `combo ${s}/${l} has >=1 event`);
}
const stacked = constructed.filter((e) => e.stack !== null);
assert.equal(stacked.length, 10, '10 events with stacks');
for (const e of stacked) assert.equal(e.level, 'ERROR', 'stacks only on ERROR');
for (const s of ['api', 'auth', 'db', 'worker']) {
  assert.ok(stacked.some((e) => e.service === s), `service ${s} has a stacked ERROR`);
}
assert.ok(stacked.filter((e) => e.stack.includes('Caused by:')).length >= 6, 'Caused by: present in >=6 stacks');
// tricky timestamp-like continuations are inside stacks, not separate events
assert.ok(stacked.some((e) => e.stack.includes('2026-12-01T00:20:09+01:00 ERROR [db] pool stats at abort')), 'ISO-like continuation in stack');
assert.ok(stacked.some((e) => e.stack.includes('Dec 01 00:41:50 mail-relay-2')), 'syslog-like continuation in stack');
assert.ok(stacked.some((e) => e.stack.includes('Dec 01 01:47:31 cache-1')), 'syslog-like continuation #2 in stack');
assert.ok(stacked.some((e) => /\n\d{10} collector: buffered 3 lines/.test(e.stack)), 'epoch-like continuation in stack');
// midnight / DST-ish normalization must matter
assert.ok(logText.includes('2026-12-01T00:30:00+01:00 INFO [api] checkout batch accepted orders=17'), 'midnight-crossing +01:00 line present');
assert.ok(constructed.some((e) => e.timestamp === '2026-11-30T23:30:00.000Z' && e.message === 'checkout batch accepted orders=17'), 'midnight +01:00 normalized back to Nov 30 UTC');
assert.ok(logText.includes('2026-11-30T22:14:05+02:00') && logText.includes('2026-11-30T22:14:05+01:00'), 'DST-ish identical wall clock pair present');
assert.ok(constructed.some((e) => e.timestamp === '2026-11-30T20:14:05.000Z') && constructed.some((e) => e.timestamp === '2026-11-30T21:14:05.000Z'), 'DST-ish pair normalizes to different UTC');
assert.ok(constructed.some((e) => e.timestamp === '2026-11-30T23:59:58.999Z'), '.999 ms boundary event');
assert.ok(constructed.some((e) => e.timestamp === '2026-12-01T00:05:00.000Z' && e.message === 'nightly vacuum started table=orders'), 'syslog Dec 01 midnight event');
// tab-indented stack survived
assert.ok(stacked.some((e) => e.stack.startsWith('at Supervisor.restart')), 'tab-indented stack trimmed correctly');
// trailing-whitespace messages got trimmed
assert.ok(constructed.every((e) => e.message === e.message.trim() && !/[\r\n\t]/.test(e.message)), 'messages trimmed, single-line');
const trailingWsLines = lines.filter((l) => /\S  $/.test(l)).length;
assert.ok(trailingWsLines >= 3, `at least 3 lines carry trailing whitespace (got ${trailingWsLines})`);
// no accidental byte duplicates beyond intended: parser saw exactly 8 dup lines
const rawEntryLines = blocks.filter((b) => b.kind !== 'malformed').flatMap((b) => [b.lines[0]]);
const dupGroups = rawEntryLines.length - new Set(rawEntryLines).size;
assert.equal(dupGroups, 8, 'only the 8 intended duplicate lines are byte-identical');
// ids strictly ascending & unique
for (let i = 1; i < constructed.length; i++) assert.ok(constructed[i].source_line > constructed[i - 1].source_line);

// --- write artifacts ---------------------------------------------------------
const expected_csv = buildCsv(constructed, parsed.duplicates_removed, parsed.malformed_skipped);
const key = {
  task: '03-extraction',
  note: 'PRIVATE ground truth for the log-extraction task. Generated deterministically by scoring/generate.mjs (seed 20261130) and cross-checked by re-parsing input/server.log with an independent reference parser. NEVER copy into model run directories.',
  log: {
    sha256: createHash('sha256').update(logText).digest('hex'),
    total_lines: parsed.total_lines,
    entry_lines_total: parsed.entry_lines,
    first_occurrence_entry_lines: parsed.entry_lines - parsed.duplicates_removed,
    duplicate_copy_lines: parsed.duplicates_removed,
    continuation_lines: parsed.continuation_lines,
    malformed_lines: parsed.malformed_skipped,
  },
  duplicates_removed: parsed.duplicates_removed,
  malformed_skipped: parsed.malformed_skipped,
  event_count: constructed.length,
  events: constructed,
  expected_csv,
};

mkdirSync(join(TASK, 'input'), { recursive: true });
writeFileSync(join(TASK, 'input', 'server.log'), logText, 'utf8');
writeFileSync(join(HERE, 'answer-key.json'), JSON.stringify(key, null, 2) + '\n', 'utf8');

// --- stats for the builder ----------------------------------------------------
const byLevel = Object.fromEntries(LEVELS.map((l) => [l, constructed.filter((e) => e.level === l).length]));
const byService = Object.fromEntries(SERVICES.map((s) => [s, constructed.filter((e) => e.service === s).length]));
const byFmt = {};
for (const ev of events) byFmt[ev.fmt] = (byFmt[ev.fmt] || 0) + 1;
console.log('=== task 03 build OK ===');
console.log(`log lines:            ${parsed.total_lines}`);
console.log(`events (deduped):     ${constructed.length}`);
console.log(`entry lines:          ${parsed.entry_lines} first-occurrence + ${parsed.duplicates_removed} duplicate copies`);
console.log(`continuation lines:   ${parsed.continuation_lines}`);
console.log(`malformed lines:      ${parsed.malformed_skipped}`);
console.log(`stacks:               ${stacked.length} events (with 'Caused by:': ${stacked.filter((e) => e.stack.includes('Caused by:')).length})`);
console.log(`levels:               ${JSON.stringify(byLevel)}`);
console.log(`services:             ${JSON.stringify(byService)}`);
console.log(`formats:              ${JSON.stringify(byFmt)}`);
console.log(`log sha256:           ${key.log.sha256}`);
console.log(`wrote: input/server.log, scoring/answer-key.json`);
