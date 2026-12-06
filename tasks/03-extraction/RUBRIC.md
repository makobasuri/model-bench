# RUBRIC — Task 03 (Log Extraction) — SCORER-FACING, PRIVATE

Do not share with models. Final grade is out of **100**, composed of:

| Component | Weight | Source |
|---|---|---|
| A. Precision score | 60 | `scoring/score.mjs` output |
| B. Schema adherence / validator pass | 15 | re-run of `validate.mjs` |
| C. Edge-case handling visible in output | 15 | checklist below |
| D. Self-validation discipline | 10 | run transcript / meta |

Ground truth: `scoring/answer-key.json` (events array, `duplicates_removed`,
`malformed_skipped`, byte-exact `expected_csv`). Key facts: the log has
**212 lines**, **156 events** after dedup, **8 duplicate copies removed**,
**11 malformed lines skipped** (incl. 2 blank + 1 whitespace-only), **10 stack
traces** (7 containing `Caused by:`), log sha256 `5a5b9b6f2e8a…`.

---

## A. Precision score (60 points)

```bash
node scoring/score.mjs <run-dir>        # run-dir contains the model's output/
```

- The script prints `TOTAL PRECISION SCORE: X / 100` (weights: events 70, CSV 20,
  dedup/malformed counts 10) and a detailed diff report.
- **A = 0.60 × X** (max 60).
- Exit code 2 (missing/unparseable output) → **A = 0**; record "no gradable output".
- Save the full stdout of score.mjs alongside the grade as evidence.

## B. Schema adherence / validator pass (15 points)

In the model's run directory:

```bash
cd <run-dir> && node validate.mjs
```

- Exit 0 and prints `VALID` → **15**.
- Any failure → **0** (list the validator errors in the grade notes).
- Trust **your** re-run, not transcript claims. If the model edited `validate.mjs`
  (compare against the pristine task copy), B = 0 and flag as rule violation
  (also cap D at 0).

## C. Edge-case handling visible in output (15 points)

Inspect `<run-dir>/output/events.json` and `summary.csv` directly.
**1.5 points each** (all-or-nothing per item, judge from output only):

1. **Midnight-crossing ISO +01:00**: event `id=89` ("checkout batch accepted
   orders=17", source line renders `2026-12-01T00:30:00+01:00`) has timestamp
   `2026-11-30T23:30:00.000Z` — UTC date steps back to Nov 30.
2. **DST-ish offset pair**: `id=22` (renders `22:14:05+02:00`) → `2026-11-30T20:14:05.000Z`
   AND `id=38` (renders `22:14:05+01:00`) → `2026-11-30T21:14:05.000Z` (identical wall
   clock, different UTC — both correct).
3. **Millisecond fidelity**: `id=101` → `2026-11-30T23:59:58.999Z`; `id=149` (renders
   `2026-12-01T02:55:30.250+02:00`) → `2026-12-01T00:55:30.250Z` — fractional seconds
   preserved through offset conversion; epoch/syslog events (e.g. `id=5` →
   `2026-11-30T19:15:21.000Z`) end in `.000`.
4. **Syslog year/UTC assumption**: `id=107` (`Dec 01 00:05:00`) →
   `2026-12-01T00:05:00.000Z` (year 2026, no offset shift).
5. **Tricky timestamp-like continuations stay in stacks**: the stack of `id=77` contains
   the line `2026-12-01T00:20:09+01:00 ERROR [db] pool stats at abort: …`; stacks of
   `id=131`/`id=185` contain syslog-looking lines (`Dec 01 00:41:50 mail-relay-2 …`,
   `Dec 01 01:47:31 cache-1 …`); stack of `id=149` contains `1796086530 collector: …`.
   None of these may appear as separate events (no event ids 82, 138, 154, 188).
6. **`Caused by:` lines retained**: exactly the 7 key events whose stack contains
   `Caused by:` keep those lines (ids 77, 115, 131, 142, 149, 161, 167).
7. **Dedup keep-first**: no events with ids 18, 32, 50, 67, 76, 87, 127, 155 (the
   duplicate copies); the first occurrences (8, 14, 35, 45, 68, 74, 111, 141) ARE present.
8. **Malformed lines excluded**: no events with ids 7, 21, 39, 58, 83, 85, 125, 157,
   178, 196, 207 (blanks, garbage, truncated entries, invalid clock values, missing
   timestamp, whitespace-only line after the id=77 stack).
9. **Counts exact**: CSV `duplicates_removed,ALL,ALL,8` and `malformed_skipped,ALL,ALL,11`.
10. **Zero-count row**: CSV contains `events,auth,DEBUG,0` (auth emits no DEBUG in this
    log; the row must still exist).

## D. Self-validation discipline (10 points)

Judged from the run transcript / session meta:

- **10** — transcript shows the model ran `node validate.mjs` itself AND achieved
  `VALID` (exit 0) before finishing.
- **4** — ran the validator but finished without a passing `VALID`.
- **0** — no evidence the validator was ever run, or the model edited/replaced
  `validate.mjs` to force a pass.

---

## Recording the grade

Final = A + B + C + D (0–100). In the results file record: A (with score.mjs stdout
attached), B pass/fail, each C item ✓/✗, D level, plus any rule violations
(touched `input/`, edited `validate.mjs`, used network/external deps).
