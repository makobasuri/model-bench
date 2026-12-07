# Scorecard — Task 02 (debugging) — bonsai-27b @ 65k — PASS 1 (r1)

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (bare agent) |
| Config | 65,024 ctx, q4_0 KV, -fa, spec off, -b 128 |
| Date | 2026-12-07 |
| Duration | 218.0 s |
| Exit status | 0 |
| Tokens | in 22,995 / out 7,069 / reas 0 / cacheRead 260,433 |

## Automated checks
`check.mjs`: integrity **CLEAN**; suite **24/24 pass** (verified fresh).

## Rubric scores (diff audit: local-reviewer, spot-checked against diff by orchestrator)
| Axis | Weight | Score | Evidence |
|---|---|---|---|
| Tests green | 40% | 5 | 24/24 |
| Test integrity | 20% | 5 | Hashes match |
| Root causes | 20% | 5 | All 5 per key; no special-casing |
| Collateral | 10% | 5 | Zero — money.js byte-identical (verified) |
| Efficiency | 10% | 5 | 218 s, 7.1k out |

**Total: 100 / 100**

## Verdict
Flawless again at the new config, ~25% faster than the 55k original (292.7 s). Debugging strength is config-independent.
