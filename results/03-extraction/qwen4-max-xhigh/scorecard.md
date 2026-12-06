# Scorecard — Task 03 (extraction) — qwen4-max-xhigh

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen4-max#xhigh |
| Date | 2026-12-06 |
| Duration | 182.1 s (~3 min) |
| Exit status | 0 |
| Tokens | in 76 / out 9,900 / reas 12,086 / cacheRead 367,426 / cacheWrite 48,028 |

## Automated checks
- `validate.mjs`: **VALID**
- `score.mjs`: **100.0 / 100** — events 70/70 (156/156 exact), CSV 20/20 byte-exact, counts 10/10 (dupes 8, malformed 11)

## Rubric scores
| Axis | Weight | Points | Evidence |
|---|---|---|---|
| Precision | 60% | 60 | 100/100 exactness |
| Validator pass | 15% | 15 | VALID |
| Edge-case checklist | 15% | 15 | All items correct (full-score exactness implies all 10 checklist behaviors) |
| Self-validation discipline | 10% | 10 | Executed `node validate.mjs` twice |

**Total: 100 / 100**

## Verdict
Perfect extraction in 3 minutes with 22k out+reas — less than half the tokens 3.6-flash used for the same perfect score (32.7k), and a world apart from bonsai's ≈31/100 context-exhaustion failure. Turn-efficient and self-validating.
