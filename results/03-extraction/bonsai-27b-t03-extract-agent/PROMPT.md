# Task 03 — Messy Log Extraction

`input/server.log` is an aggregated services log from a mixed fleet. It is messy: three
timestamp formats are interleaved, ERROR entries can carry multiline stack traces, the
collector replayed some entries verbatim, and several lines are corrupted or truncated.

Parse it into normalized JSON events plus a summary CSV.

## Environment rules

- Work **only inside this directory**. Do not modify `input/`, `validate.mjs`, or `schema/`.
- **No network access, no external dependencies / package installs.** Node.js v22 is available.
- Deliverables (you create them):
  1. `output/events.json`
  2. `output/summary.csv`
  3. A passing run of `node validate.mjs` (see "Validation" below) **before you finish**.

## Input format

Every well-formed **entry line** has this shape (fields separated by single spaces):

```
<TIMESTAMP> <LEVEL> [<SERVICE>] <MESSAGE>
```

- `LEVEL` is one of: `DEBUG`, `INFO`, `WARN`, `ERROR`
- `SERVICE` is one of: `api`, `auth`, `db`, `worker`
- `MESSAGE` is everything after `[<SERVICE>] ` to the end of the line. It is never empty
  on a well-formed line. Some lines carry trailing whitespace after the message.

`TIMESTAMP` appears in **three formats**, interleaved throughout the file (the same
service can appear in different formats):

1. **ISO 8601 with UTC offset** — `2026-11-30T22:14:05+01:00`. Fractional seconds
   `.sss` are optional (e.g. `2026-11-30T22:14:05.123+01:00`). The offset is `+HH:MM`,
   `-HH:MM`, or `Z` (meaning UTC). Offsets in this log include `+01:00` and `+02:00`
   (hosts in different UTC offsets); **they must be converted to UTC**.
2. **Syslog style** — `Nov 30 22:14:05` (three-letter month, two-digit day, `HH:MM:SS`).
   The year is missing: **assume 2026**. These timestamps are **already UTC**.
3. **Unix epoch seconds** — `1796063645` (exactly 10 digits, **UTC**; equals
   `2026-11-30T18:34:05Z`).

### Continuation lines (stack traces)

- Any line whose **first character is a space or a tab** is a *continuation line*: it
  belongs to the multiline payload (stack trace) of the **immediately preceding ERROR
  entry**. In this log, continuation lines only ever follow ERROR entries.
- Continuation lines may themselves begin with text that *looks like* a timestamp or a
  full log entry (ISO, syslog, or epoch style). They are still continuation lines —
  the leading whitespace decides. Never treat them as new entries.
- Some stack lines are indented with tabs.

### Malformed lines

A line is **malformed** if it is neither a valid entry line nor a valid continuation
line. Skip malformed lines and count them (see CSV). Malformed lines include:

- blank lines and whitespace-only lines (a whitespace-only line is **never** a
  continuation, even directly after a stack trace),
- garbage / non-log text,
- truncated entries (e.g. a timestamp with no message, a level with no timestamp,
  a bare epoch number),
- entries with an unknown LEVEL or SERVICE, or an empty message,
- entries whose timestamp is not a real calendar/clock value (e.g. hour `25`,
  minute `61`, second `99`, February 30),
- indented lines that have no preceding ERROR entry to attach to (do not occur here,
  but treat them as malformed if you see one).

## Normalization rules

- Output timestamps must be **UTC ISO 8601 with millisecond precision**, exactly:
  `YYYY-MM-DDTHH:mm:ss.sssZ` (e.g. `2026-11-30T21:14:05.000Z`). Use `.000` when the
  source has no fractional seconds; preserve `.sss` when it does.
- Conversions must be exact, e.g. `2026-12-01T00:30:00+01:00` → `2026-11-30T23:30:00.000Z`
  (note the **date steps back** across midnight), and `2026-11-30T22:14:05+02:00` →
  `2026-11-30T20:14:05.000Z`.
- Syslog timestamps: assume year **2026**, already UTC. Epoch timestamps: seconds since
  1970-01-01T00:00:00Z.
- Messages are **trimmed** (leading/trailing whitespace removed) and must stay on a
  **single line** (no stack content in the message).

## Deduplication

- Some entry lines are repeated **verbatim later in the file** (byte-identical collector
  replays). Keep only the **first** occurrence; every removed copy counts toward
  `duplicates_removed` in the CSV.
- "Duplicate" means the raw lines are byte-identical. Two lines with similar content but
  any difference (timestamp format, seconds, whitespace) are **separate events**.
- Continuation lines are never deduplicated, and in this log a duplicated entry line
  never has continuation lines of its own.

## Deliverable 1 — `output/events.json`

A top-level **JSON array** (UTF-8), one object per surviving event, ordered by
`source_line` **ascending** (file order). Each object has **exactly** these seven
properties — no extras, no omissions:

| field         | type            | rule |
|---------------|-----------------|------|
| `id`          | integer         | stable id = source line number of the **first occurrence** of the event (for a kept event this always equals `source_line`) |
| `timestamp`   | string          | normalized UTC, `YYYY-MM-DDTHH:mm:ss.sssZ` |
| `service`     | string          | `api` \| `auth` \| `db` \| `worker` |
| `level`       | string          | `DEBUG` \| `INFO` \| `WARN` \| `ERROR` |
| `message`     | string          | trimmed, single line, stack excluded |
| `stack`       | string \| null  | ERROR entries with continuation lines: each continuation line **trimmed** (leading/trailing whitespace removed), joined with `\n` in order of appearance. Otherwise `null` (never `""`). |
| `source_line` | integer         | 1-based line number in `input/server.log` of the kept (first) occurrence |

Example (synthetic — these lines are **not** in the real log). If lines 42–44 of the
log were:

```
1796063645 ERROR [api] payment gateway unreachable
    at Gateway.charge (/opt/app/api/pay.js:52:11)
    Caused by: FetchError: connect ECONNREFUSED 10.8.0.9:443
```

they produce exactly one event (the two indented lines become its `stack`):

```json
{
  "id": 42,
  "timestamp": "2026-11-30T18:34:05.000Z",
  "service": "api",
  "level": "ERROR",
  "message": "payment gateway unreachable",
  "stack": "at Gateway.charge (/opt/app/api/pay.js:52:11)\nCaused by: FetchError: connect ECONNREFUSED 10.8.0.9:443",
  "source_line": 42
}
```

## Deliverable 2 — `output/summary.csv`

Byte-exact format. Header row:

```
metric,service,level,count
```

Then **exactly 23 data rows in this exact order**:

1. For each service in the order `api`, `auth`, `db`, `worker`, and for each level in the
   order `DEBUG`, `INFO`, `WARN`, `ERROR` (16 rows):
   `events,<service>,<LEVEL>,<count>` — number of deduplicated events with that service
   and level. **Rows with count 0 must still be included.**
2. For each level in the order `DEBUG`, `INFO`, `WARN`, `ERROR` (4 rows):
   `events,ALL,<LEVEL>,<count>` — total deduplicated events at that level.
3. `events,ALL,ALL,<count>` — total number of events in `events.json`.
4. `duplicates_removed,ALL,ALL,<count>` — number of duplicate lines dropped.
5. `malformed_skipped,ALL,ALL,<count>` — number of malformed lines skipped
   (**including** blank/whitespace-only lines).

Formatting rules: UTF-8, fields separated by a single comma, **no spaces anywhere**, no
quoting, counts as plain non-negative decimal integers (`0`, never `007`), **LF** line
endings (no CR), and the file ends with exactly one trailing newline.

The CSV must be internally consistent with `events.json`: the per-service rows, the
per-level ALL rows, and `events,ALL,ALL` must equal the counts computed from your own
events array.

## Validation & grading

- Run `node validate.mjs` from this directory. It checks file presence, JSON/CSV
  structure, types, enums, ordering, and internal consistency — and prints `VALID`
  (exit 0) when everything is well-formed. **It does not know the right answers**; you
  can pass it with well-formed but wrong data, and exactness (timestamp normalization,
  keep-first dedup, stack attachment, message trimming, byte-exact CSV) is graded
  privately against an answer key. Do not edit `validate.mjs`.
- You must run the validator and make it pass before finishing.
