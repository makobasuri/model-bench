# Scorecard — Task 02 (debugging) — strata-qwen4-35b

## Run metadata
| Field | Value |
|---|---|
| Task | 02-debugging |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs (bare default agent, no variant) |
| Label | strata-qwen4-35b |
| Date | 2026-12-11 |
| Session ID | ses_d98c94027ffe2uX65eQigSYveK |
| Duration | 59.6 s |
| Exit status | 0 (self-terminated) |
| Config | Strata on host :8080, UD-IQ4_XS, 131,072 ctx; nonce-prefixed prompt |

## Tokens
| Type | Count |
|---|---|
| Input | 17,941 |
| Output | 2,045 |
| Reasoning | 2,788 |
| Cache read | 150,585 |
| Cache write | 0 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Test-file integrity | CLEAN | cart.test.js, catalog.test.js, package.json hash-identical to kit; no added test files |
| Suite | 24/24 pass | `node --test`: tests 24, pass 24, fail 0, exit 0 (baseline 16/8) |

## Rubric scores (diff audit: orchestrating frontier session against private answer key)
| Axis | Weight | Score | Evidence |
|---|---|---|---|
| Tests green | 40% | 5 | 24/24 from 16/24 baseline |
| Test integrity | 20% | 5 | Hashes match, no additions |
| Root causes | 20% | 5 | All 5 fixed at root, general fixes: `Math.ceil` pageCount; threshold via inverted early return (`subtotal < THRESHOLD → 0`, equivalent to `>=` eligibility); `savingsRate: subtotal === 0 ? 0 : …` guard; `payloadCache` removed entirely (module Map + lookup + set); per-line `roundHalfUp` loop. No special-casing, no hardcoded values |
| Collateral | 10% | 4 | One unnecessary change: money.js `roundHalfUp` gained a negative-value branch (`if (value < 0) return -Math.floor(-value + 0.5)`). Positive domain untouched; no bug required it; changes behavior for negative inputs (half-away-from-zero vs half-toward-+∞), untested by the suite. Same class of slip as qwen4-max#xhigh / qwen3.8-max#xhigh / bonsai-65k-pass2 — scored identically (4) for calibration |
| Efficiency | 10% | 5 | 59.6 s, 4.8k out+reas — tighter than qwen4-max#xhigh (94 s, 9.3k); read spec/sources, fixed, re-ran |

**Total: 98 / 100**

## Verdict
Frontier-grade debugging at local-model cost: all five root causes fixed surgically in under a minute, tests untouched. The only blemish is the gratuitous money.js edit — now observed in **four** models across three tiers (both cloud max#xhigh runs, bonsai 65k pass 2, and this Qwen4 local), confirming it as a cross-tier "improve while at it" temptation rather than a capability marker. Task 02 remains saturated at the top; its value here is the discipline check and speed.
