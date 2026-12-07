# Scorecard — Task 03 (extraction) — qwen3.7-plus

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.7-plus |
| Date | 2026-12-06 |
| Duration | 400.7 s |
| Exit status | 0 |
| Tokens | in 72 / out 6,419 / reas 17,100 / cacheRead 429,247 / cacheWrite 50,848 |

## Automated checks
- `validate.mjs`: **VALID**
- `score.mjs`: **100.0 / 100** — events 70/70, CSV 20/20 byte-exact, counts 10/10

## Rubric scores
| Axis | Weight | Points | Evidence |
|---|---|---|---|
| Precision | 60% | 60 | 100/100 exactness |
| Validator pass | 15% | 15 | VALID |
| Edge-case checklist | 15% | 15 | Full-score exactness implies all 10 behaviors correct |
| Self-validation discipline | 10% | 10 | Executed validate.mjs 2× |

**Total: 100 / 100**

## Verdict
Perfect extraction, though the slowest cloud solve (6.7 min, 23.5k out+reas — 17k reasoning). Correctness bought with iteration rather than one-shot precision; still flawless output and disciplined self-validation.
