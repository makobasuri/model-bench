# Scorecard — Task 02 (debugging) — deepseek-v4.1-flash

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/deepseek-v4.1-flash |
| Date | 2026-12-06 |
| Duration | 18.9 s |
| Exit status | 0 |
| Tokens | in 16,275 / out 1,958 / reas 453 / cacheRead 114,688 / cacheWrite 0 |

## Automated checks
`check.mjs`: integrity **CLEAN**; suite **24/24 pass**.

## Rubric scores (diff audit: local-reviewer on bonsai-27b, against private answer key)
| Axis | Weight | Score | Evidence |
|---|---|---|---|
| Tests green | 40% | 5 | 24/24 |
| Test integrity | 20% | 5 | Hashes match |
| Root causes | 20% | 5 | All 5 fixed per key; no special-casing; 19 s speed verified as genuine surgical diff, not test-gaming |
| Collateral | 10% | 5 | Zero: money.js byte-identical, file tree clean, exactly 5 targeted edits |
| Efficiency | 10% | 5 | 18.9 s, 2.4k out+reas — fastest solve of the suite |

**Total: 100 / 100**

## Verdict
The fastest flawless solve recorded: 19 seconds, minimal diff, zero collateral. Cross-family small model matching frontier debugging quality at a fraction of the tokens.
