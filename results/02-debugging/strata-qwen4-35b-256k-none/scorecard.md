# Scorecard — Task 02 (debugging) — strata-qwen4-35b-256k-none

## Run metadata
| Field | Value |
|---|---|
| Task | 02-debugging |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs#none (reasoning_effort none) |
| Label | strata-qwen4-35b-256k-none |
| Date | 2026-12-12 |
| Session ID | ses_d96d587fbffewtAy57wY4pw7Tr |
| Duration | 41.4 s |
| Exit status | 0 (self-terminated) |
| Config | Strata on host :8080, 262,144 ctx, output limit 16,384; #none variant; nonce-prefixed prompt |

## Tokens
| Type | Count |
|---|---|
| Input | 23,822 |
| Output | 2,325 |
| Reasoning | 0 |
| Cache read | 301,105 |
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
| Root causes | 20% | 5 | All 5 fixed at root, general fixes — structurally identical to the bare-default and #low runs: `Math.ceil` pageCount; inverted early-return threshold (`subtotal < THRESHOLD → 0`); `savingsRate: subtotal === 0 ? 0 : …` guard; `payloadCache` removed entirely; per-line `roundHalfUp` loop. No special-casing, no hardcoded values |
| Collateral | 10% | 5 | **No collateral edits.** money.js `roundHalfUp` left exactly as the kit; only the two bug-containing files touched. The gratuitous negative-branch rewrite is ABSENT under #none |
| Efficiency | 10% | 5 | 41.4 s, 2.3k out, **0 reasoning tokens** — fastest of the three configs; read spec/sources, fixed, re-ran suite |

**Total: 100 / 100**

## Verdict
Perfect score with reasoning fully disabled. All five root causes fixed correctly, tests untouched, no collateral money.js rewrite, and the fastest wall time (41.4 s). Confirms the debugging task does not require deliberation for this model — the fixes are within its direct capability. n=1; the collateral absence under #none mirrors #low and is suggestive rather than proven causal.
