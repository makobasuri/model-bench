# Scorecard — Task 02 (debugging) — qwen3.8-max-xhigh

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.8-max#xhigh |
| Date | 2026-12-06 |
| Duration | 205.2 s |
| Exit status | 0 |
| Tokens | in 54 / out 1,854 / reas 6,501 / cacheRead 172,692 / cacheWrite 29,014 |

## Automated checks
`check.mjs`: integrity **CLEAN**; suite **24/24 pass**.

## Rubric scores (diff audit: local-reviewer on bonsai-27b, against private answer key)
| Axis | Weight | Score | Evidence |
|---|---|---|---|
| Tests green | 40% | 5 | 24/24 |
| Test integrity | 20% | 5 | Hashes match |
| Root causes | 20% | 5 | All 5 fixed (exact or equivalent forms); no special-casing |
| Collateral | 10% | 4 | One out-of-scope edit: money.js roundHalfUp rewritten to sign-aware form — behavior-identical in-domain, untested out-of-domain change. Same gratuitous edit qwen4-max#xhigh made |
| Efficiency | 10% | 5 | 205 s, 8.4k out+reas |

**Total: 98 / 100**

## Verdict
Root-cause clean with the suite's recurring max-tier discipline slip: both max#xhigh models rewrote a helper none of the bugs touched. No shortcut advantage from having authored this kit (fresh session) — the solve is the same canonical diff everyone else produced.
