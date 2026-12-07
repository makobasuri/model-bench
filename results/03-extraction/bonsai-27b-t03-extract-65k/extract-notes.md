# Task 03-extraction — extraction notes (FINAL)

## Result: DONE — `node validate.mjs` prints VALID, exit 0

- `output/events.json`: 156 events, ordered by source_line ascending, fields in order
  `id, timestamp, service, level, message, stack, source_line` (id === source_line).
- `output/summary.csv`: header + 23 data rows, LF endings, single trailing newline, plain ints.
- Generator: `extract.mjs` (deterministic; re-run with `node extract.mjs` to regenerate).

## Final accounting (212 lines total)

| category | count | lines |
|---|---|---|
| events (first occurrences) | 156 | — |
| duplicates_removed (byte-identical entry replays, keep first) | 8 | 18, 32, 50, 67, 76, 87, 127, 155 |
| malformed_skipped | 11 | 7, 21, 39, 58, 83, 85, 125, 157, 178, 196, 207 |
| continuation lines (attached to preceding ERROR stack) | 37 | 78–82, 95–96, 102–103, 116–119, 132–138, 143–145, 150–154, 162–164, 168–170, 186–188 |

212 = 156 + 8 + 11 + 37.

## Malformed details
- 7, 58, 83: blank / whitespace-only (never continuations)
- 21, 85, 157: garbage (corrupted buffer, segfault line, log-rotation marker)
- 39, 125, 178, 207: truncated entries (`Nov 30 23:04:11 INFO`; bare `1796155200`; `... ERROR [db]` w/o message; `ERROR [worker] ...` w/o timestamp)
- 196: invalid clock `2026-11-30T25:61:99+01:00` (hour 25, min 61, sec 99)

## Duplicate pairs (byte-identical, keep first)
8↔18, 14↔32, 35↔50, 45↔67, 68↔76, 74↔87, 111↔127, 141↔155.

## Stack blocks (10 ERROR entries with stacks)
- 77: 5 lines (incl. line 82 — indented, looks like an ISO entry but is a continuation)
- 94: 2 lines; 101: 2; 115: 4; 131: 7 (Python traceback, incl. line 138 syslog-looking continuation)
- 142: 3; 149: 5 (incl. line 154 epoch-looking continuation); 161: 3
- 167: 3 (TAB-indented lines 168–170); 185: 3 (incl. line 188 syslog-looking continuation)

## Timestamp rules implemented
- ISO 8601: `+HH:MM`/`-HH:MM` offset subtracted (build as UTC wall-clock, subtract offset); `Z` = no shift; optional `.sss` fraction (default 000).
- Syslog `Mon DD HH:MM:SS`: year 2026, already UTC.
- Epoch: 10 digits → `ms = +s * 1000` (NOT `Date.UTC(ms)` — that was the bug found mid-task: it passed ms as the year → NaN timestamps).
- Validation: calendar/clock checks (month 1–12, day ≤ daysInMonth, h ≤ 23, min/sec ≤ 59); failures → malformed.
- Output format: `YYYY-MM-DDTHH:mm:ss.sssZ` via UTC getters, always 3-digit ms.

## Verification performed
- All 41 epoch-derived events match independent `new Date(+s*1000).toISOString()`.
- All 156 timestamps round-trip (`new Date(t).toISOString() === t`).
- All 37 continuation lines preceded by an ERROR entry (no orphans).
- All 8 duplicate pairs verified byte-identical via raw-line Map (trailing whitespace matters — lines 12, 88, 180 have trailing spaces and do NOT collide with others).
- CSV checked with `od -c`: LF only, no CR, one trailing newline, 23 rows.
- Field order, id===source_line, strict ascending, no extra fields — all verified programmatically.
- `node validate.mjs` → `VALID`, exit 0.

## Notes / gotchas
- Manual pre-scan estimated 36 continuation lines; actual is 37 (block 132–138 has 7 lines, not 6). 156 events is correct.
- `xxd` not installed in sandbox; use `od -c` / Node for byte inspection.
- Input file untouched (read-only). `PROMPT.md`, `validate.mjs`, `schema/`, `input/` unmodified.
