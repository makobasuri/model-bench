# Extraction task notes (03-extraction / bonsai-27b-t03-extract-rep3)

## Goal
Parse `input/server.log` (212 lines) → `output/events.json` + `output/summary.csv`, then pass `node validate.mjs`.

## Rules (from PROMPT.md, confirmed by re-read)
- Entry line: `<TIMESTAMP> <LEVEL> [<SERVICE>] <MESSAGE>`; LEVEL ∈ {DEBUG,INFO,WARN,ERROR}; SERVICE ∈ {api,auth,db,worker}; message non-empty (trim).
- Timestamps:
  1. ISO 8601 w/ offset `+01:00`/`+02:00`/`Z`, optional `.sss` → convert to UTC.
  2. Syslog `Mon DD HH:MM:SS` → year 2026, already UTC.
  3. Epoch: exactly 10 digits → UTC.
  - Output exactly `YYYY-MM-DDTHH:mm:ss.sssZ`, `.000` when no fraction.
  - Reject invalid calendar/clock (hour 25, min 61, sec 99, Feb 30).
- Continuation: first char space/tab AND not whitespace-only → attaches to immediately preceding KEPT ERROR entry. Whitespace-only lines = malformed, never continuations.
- Dedup: byte-identical RAW entry lines keep first occurrence; count rest as duplicates_removed. Continuations never deduped.
- stack = trimmed continuation lines joined with `\n`; null when absent (never "").
- Events ordered by source_line ascending; exactly 7 fields; id === source_line.
- CSV: header `metric,service,level,count`, 23 fixed rows (16 service×level, 4 level-ALL, ALL-ALL events, duplicates_removed, malformed_skipped); UTF-8, LF only, one trailing newline, plain ints, no spaces/quotes.

## Expected classification (manual pass, line numbers)
- malformed (11): 7, 21, 39, 58, 83, 85, 125, 157, 178, 196, 207
- duplicates, 2nd occurrence (8): 18(=8), 32(=14), 50(=35), 67(=45), 76(=68), 87(=74), 127(=111), 155(=141)
- continuation groups (37 lines):
  - 78-82 → err 77 (5)
  - 95-96 → err 94 (2)
  - 102-103 → err 101 (2)
  - 116-119 → err 115 (4)
  - 132-138 → err 131 (7)
  - 143-145 → err 142 (3)
  - 150-154 → err 149 (5)  [line 154 "1796086530 collector: ..." is a continuation]
  - 162-164 → err 161 (3)
  - 168-170 → err 167 (3, tab-indented)
  - 186-188 → err 185 (3)
- expected events: 212 - 37 - 11 - 8 = 156

## Anchors for conversion checks
- 1796063645 → 2026-11-30T18:34:05.000Z (spec)
- 2026-12-01T00:30:00+01:00 → 2026-11-30T23:30:00.000Z (spec)
- 2026-11-30T22:14:05+02:00 → 2026-11-30T20:14:05.000Z (spec)
- 2026-11-30T20:00:01+01:00 → 2026-11-30T19:00:01.000Z

## State
- Parser: `parse.mjs` (working dir) — read input, classify, dedup, write outputs, print classification report to stdout for diffing vs expected lists above.
- Next: run parse.mjs, compare report to expected, run `node validate.mjs`, spot-check events.
