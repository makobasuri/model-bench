# Scorecard — Task 03 (extraction) — qwen3.6-flash

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.6-flash |
| Date | 2026-12-06 |
| Duration | 285.3 s |
| Exit status | 0 |
| Tokens | in 174 / out 12,566 / reas 20,137 / cacheRead 1,344,691 / cacheWrite 64,496 |

## Automated checks
- `validate.mjs`: **VALID**
- `score.mjs`: **100.0 / 100** — events 70/70 (156/156 exact), CSV 20/20 byte-exact, counts 10/10 (dupes 8, malformed 11)

## Rubric scores
| Axis | Weight | Points | Evidence |
|---|---|---|---|
| Precision | 60% | 60 | 100/100 exactness |
| Validator pass | 15% | 15 | VALID |
| Edge-case checklist | 15% | 15 | All 10 items correct (3 timestamp formats incl. offset→UTC and midnight crossings, stacks incl. Caused-by and tricky continuations, dedup keep-first, malformed classification, trims, zero-count rows) |
| Self-validation discipline | 10% | 10 | Executed `node validate.mjs` twice; no out-of-directory writes |

**Total: 100 / 100**

## Verdict
Perfect extraction with full edge-case coverage and genuine self-validation, in under 5 minutes. Direct contrast to bonsai's ≈31/100 context-exhaustion failure on the identical task — the clearest separation so far between local-quantized and cloud tiers.
