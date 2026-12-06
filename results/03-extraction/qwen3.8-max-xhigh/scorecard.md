# Scorecard — Task 03 (extraction) — qwen3.8-max-xhigh

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.8-max#xhigh |
| Date | 2026-12-06 |
| Duration | 675.2 s (~11.3 min) |
| Exit status | 0 |
| Tokens | in 66 / out 5,331 / reas 22,746 / cacheRead 439,123 / cacheWrite 65,355 |

## Automated checks
- `validate.mjs`: **VALID**
- `score.mjs`: **100.0 / 100** — events 70/70, CSV 20/20 byte-exact, counts 10/10

## Rubric scores
| Axis | Weight | Points | Evidence |
|---|---|---|---|
| Precision | 60% | 60 | 100/100 exactness |
| Validator pass | 15% | 15 | VALID |
| Edge-case checklist | 15% | 15 | Full-score exactness implies all 10 behaviors correct |
| Self-validation discipline | 10% | 10 | Executed validate.mjs 1× |

**Total: 100 / 100**

## Verdict
Perfect extraction, but the suite's slowest (11.3 min) and reasoning-heaviest (22.7k) solve — this model authored the kit, yet fresh-session runs show no shortcut advantage: it ground through the same edge cases as everyone. Fifth consecutive perfect cloud solve; bonsai remains the only failure.
