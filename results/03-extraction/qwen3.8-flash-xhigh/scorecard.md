# Scorecard — Task 03 (extraction) — qwen3.8-flash-xhigh

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.8-flash#xhigh |
| Date | 2026-12-06 |
| Duration | 191.0 s |
| Exit status | 0 |
| Tokens | in 78 / out 4,810 / reas 10,310 / cacheRead 361,675 / cacheWrite 44,012 |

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
Perfect extraction in 3.2 min with 15.1k out+reas — reasoning effort went into correctness, not iterations. Fourth consecutive perfect cloud solve; bonsai remains the only failure on this task.
