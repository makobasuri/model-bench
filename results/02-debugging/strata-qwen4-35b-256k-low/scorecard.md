# Scorecard — Task 02 (debugging) — strata-qwen4-35b-256k-low

## Run metadata
| Field | Value |
|---|---|
| Task | 02-debugging |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs#low (reasoning_effort low) |
| Label | strata-qwen4-35b-256k-low |
| Date | 2026-12-12 |
| Session ID | ses_d96d6341effeK1LjhFOzzKU1T4 |
| Duration | 44.0 s |
| Exit status | 0 (self-terminated) |
| Config | Strata on host :8080, 262,144 ctx, output limit 16,384; #low variant; nonce-prefixed prompt |

## Tokens
| Type | Count |
|---|---|
| Input | 34,666 |
| Output | 1,625 |
| Reasoning | 747 |
| Cache read | 72,302 |
| Cache write | 0 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Test-file integrity | PASS | check.mjs: test/cart.test.js, test/catalog.test.js, package.json hashes match kit; no added test files |
| Suite | PASS | 24/24 (baseline 16/24), exit 0 |
| Changed files | PASS | Only src/cart.js, src/catalog.js differ from kit (diff -rq); **money.js untouched** |

## Rubric scores (diff audit: orchestrating frontier session against private answer key; calibrated vs the 256K bare-default scorecard)
| Axis | Weight | Score | Evidence |
|---|---|---|---|
| Tests green | 40% | 5 | 24/24 from 16/24 baseline |
| Test integrity | 20% | 5 | Hashes match, no additions |
| Root causes | 20% | 5 | All 5 fixed at root, general fixes — structurally identical to the bare-default runs: `Math.ceil` pageCount; threshold via inverted early return (`subtotal < THRESHOLD → 0`, equivalent to `>=` eligibility); `savingsRate: subtotal === 0 ? 0 : …` guard; `payloadCache` removed entirely (module Map + lookup + set); per-line `roundHalfUp` loop for the discount. No special-casing, no hardcoded values |
| Collateral | 10% | 5 | **No collateral edits.** money.js `roundHalfUp` left exactly as the kit (`Math.floor(value + 0.5)`); only the two files containing planted bugs were touched. The gratuitous negative-branch rewrite seen in the bare-default runs is ABSENT under #low |
| Efficiency | 10% | 5 | 44.0 s, 2.4k out+reas — tighter than the bare default (56.0 s / 4.2k); read spec/sources, fixed, re-ran suite |

**Total: 100 / 100**

## Verdict
Perfect score. All five root causes fixed surgically, tests untouched, and — unlike the bare-default runs at both 128K and 256K — **no gratuitous money.js rewrite**. Reduced reasoning (#low) preserved every fix while eliminating the collateral-edit slip and cutting wall time 21%. n=1: the collateral absence is suggestive, not yet a proven causal effect of the reasoning mode.
