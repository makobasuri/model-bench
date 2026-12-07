# Scorecard — Task 02 (debugging) — bonsai-27b @ 65k — PASS 2 (r2)

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (bare agent) |
| Config | 65,024 ctx, q4_0 KV, -fa, spec off, -b 128 |
| Date | 2026-12-07 |
| Duration | 238.9 s |
| Exit status | 0 |
| Tokens | in 22,872 / out 7,842 / reas 0 / cacheRead 291,026 |

## Automated checks
`check.mjs`: integrity **CLEAN**; suite **24/24 pass** (verified fresh).

## Rubric scores (diff audit: local-reviewer, spot-checked against diff by orchestrator)
| Axis | Weight | Score | Evidence |
|---|---|---|---|
| Tests green | 40% | 5 | 24/24 |
| Test integrity | 20% | 5 | Hashes match |
| Root causes | 20% | 5 | All 5 per key; no special-casing |
| Collateral | 10% | 4 | money.js roundHalfUp gained a sign branch (verified diff): behaviorally inert for this repo's non-negative domain, but beyond the 5 bugs — the same "improve while at it" slip qwen4-max#xhigh and qwen3.8-max#xhigh made |
| Efficiency | 10% | 5 | 238.9 s, 7.8k out |

**Total: 98 / 100**

## Verdict
Root-cause clean with the suite's recurring discipline slip — now observed in THREE models (both cloud max#xhigh runs and this one). The money.js rewrite is a common temptation, not a tier-specific trait. Pass-to-pass variance: 100 vs 98, identical fixes otherwise.
