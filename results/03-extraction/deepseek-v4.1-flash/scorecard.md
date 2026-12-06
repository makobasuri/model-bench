# Scorecard — Task 03 (extraction) — deepseek-v4.1-flash

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/deepseek-v4.1-flash |
| Date | 2026-12-06 |
| Duration | 40.9 s |
| Exit status | 0 |
| Tokens | in 22,836 / out 3,194 / reas 4,090 / cacheRead 256,640 / cacheWrite 0 |

## Automated checks
- `validate.mjs`: **VALID**
- `score.mjs`: **100.0 / 100** — events 70/70, CSV 20/20 byte-exact, counts 10/10

## Rubric scores
| Axis | Weight | Points | Evidence |
|---|---|---|---|
| Precision | 60% | 60 | 100/100 exactness |
| Validator pass | 15% | 15 | VALID |
| Edge-case checklist | 15% | 15 | Full-score exactness implies all 10 behaviors correct |
| Self-validation discipline | 10% | 10 | Executed validate.mjs (1×) |

**Total: 100 / 100**

## Verdict
Perfect extraction in 41 seconds with 7.3k out+reas — the fastest and most token-efficient perfect solve of the suite (vs 3.6-flash 285 s/32.7k, qwen4-max-xhigh 182 s/22k, bonsai ≈31/100 in 27 min).
