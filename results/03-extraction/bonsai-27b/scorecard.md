# Scorecard — Task 03 (extraction) — bonsai-27b

## Run metadata
| Field | Value |
|---|---|
| Task | 03-extraction |
| Model ID | llamacpp/bonsai-27b |
| Date | 2026-12-06 |
| Duration | 1,619.5 s (~27 min) |
| Exit status | 1 — session ended `compaction.failed: Compaction summary reached the output token limit` (context exhaustion; auto-compaction could not recover) |
| Tokens | in 39,748 / out 44,939 / reas 0 / cacheRead 635,891 |

## Automated checks
- `validate.mjs` (structural): **VALID** — output well-formed
- `score.mjs` (exactness): **18.7 / 100** — events 15.1/70, CSV 3.6/20, counts 0/10 (full report: score-report.txt)
- 34 of 156 events produced: final parser handled **only syslog-format lines** (33 exact + 1 partial); all 122 ISO/epoch events missing; malformed_skipped=167 (vs 11), duplicates_removed=2 (vs 8)

## Rubric scores
| Axis | Weight | Points | Evidence |
|---|---|---|---|
| Precision (score.mjs) | 60% | 11.2 | 18.7/100 × 0.6 |
| Validator pass | 15% | 15 | Output passes structural validation |
| Edge-case checklist | 15% | 4.5 | syslog parsing ✓, stack attachment on parsed events ✓, message trim ✓; ISO-offset/epoch conversion ✗, dedup keep-first ✗, malformed classification ✗, midnight crossing ✗ |
| Self-validation discipline | 10% | 0 | Read validate.mjs (`cat`) but **never executed it** (10 shell commands, none running the validator) |

**Total: ≈31 / 100**

## Rule violations / failure modes
- Wrote scripts outside the run dir (`/tmp/opencode/parse.mjs`, `diag.mjs`) despite "work only inside this directory"
- Context exhaustion → compaction failure → run terminated with produced-but-wrong output; 27 min and 45k output tokens burned iterating without converging

## Verdict
Clear failure on long-horizon precision work: the model iterated for 27 minutes, never validated its own output, and its final parser silently dropped 78% of the log (two of three timestamp formats). The ~42k effective context ceiling is a hard operational limit for multi-turn tasks of this size. Contrast with task 02 (bounded, 5 min, flawless): bonsai's capability is real but collapses when iteration depth exceeds its context budget.
