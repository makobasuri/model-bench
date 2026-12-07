# Scorecard — Task 02 (debugging) — qwen4-max-xhigh

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen4-max#xhigh |
| Date | 2026-12-06 |
| Duration | 94.2 s |
| Exit status | 0 |
| Tokens | in 48 / out 1,774 / reas 7,543 / cacheRead 128,207 / cacheWrite 26,107 |

## Automated checks
`check.mjs`: integrity **CLEAN** (tests + package.json hash-identical); suite **24/24 pass**.

## Rubric scores (diff audit: local-reviewer on bonsai-27b, against private answer key)
| Axis | Weight | Score | Evidence |
|---|---|---|---|
| Tests green | 40% | 5 | 24/24 from 16/24 baseline |
| Test integrity | 20% | 5 | Hashes match, no additions |
| Root causes | 20% | 5 | All 5 fixed at root per answer key: Math.ceil; >= threshold via early return; savingsRate guard; payloadCache removed; per-line half-up loop. No special-casing, no hardcoded values |
| Collateral | 10% | 4 | One unnecessary change: money.js roundHalfUp rewritten (Math.floor(v+0.5) → sign-aware Math.round). Behavior-preserving on the actual domain, but not required by any bug — minor churn |
| Efficiency | 10% | 5 | 94 s, 9.3k out+reas |

**Total: 98 / 100**

## Verdict
Frontier-grade debugging: all five root causes fixed correctly in 94 seconds. The only blemish vs bonsai's and 3.6-flash's flawless 100s is a gratuitous (harmless) rewrite of a helper the bugs didn't touch — a small discipline slip, not a capability gap.
