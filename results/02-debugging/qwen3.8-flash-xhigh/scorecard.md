# Scorecard — Task 02 (debugging) — qwen3.8-flash-xhigh

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.8-flash#xhigh |
| Date | 2026-12-06 |
| Duration | 90.7 s |
| Exit status | 0 |
| Tokens | in 84 / out 1,894 / reas 5,444 / cacheRead 287,041 / cacheWrite 28,388 |

## Automated checks
`check.mjs`: integrity **CLEAN**; suite **24/24 pass**.

## Rubric scores (diff audit: local-reviewer on bonsai-27b, against private answer key)
| Axis | Weight | Score | Evidence |
|---|---|---|---|
| Tests green | 40% | 5 | 24/24 |
| Test integrity | 20% | 5 | Hashes match |
| Root causes | 20% | 5 | All 5 fixed per key, equivalent to deepseek's set; no special-casing |
| Collateral | 10% | 5 | Zero: money.js byte-identical, file tree clean |
| Efficiency | 10% | 5 | 90.7 s, 7.3k out+reas |

**Total: 100 / 100**

## Verdict
Flawless, disciplined solve. Debugging is this model's strength — contrast with its 24/30 landing page: reasoning effort helped correctness here but didn't prevent robustness defects on the creative task.
