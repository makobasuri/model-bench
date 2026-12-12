# Scorecard — Task 02 (debugging) — strata-qwen4-35b-256k

## Run metadata
| Field | Value |
|---|---|
| Task | 02-debugging |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs (bare default agent, no variant) |
| Label | strata-qwen4-35b-256k |
| Date | 2026-12-12 |
| Session ID | ses_d96f92aabffegXPGgvw9ZXkDur |
| Duration | 56.0 s |
| Exit status | 0 (self-terminated) |
| Config | Strata on host :8080, 262,144 ctx (raised from 131,072), output limit 16,384 unchanged; nonce-prefixed prompt |

## Tokens
| Type | Count |
|---|---|
| Input | 17,258 |
| Output | 1,867 |
| Reasoning | 2,363 |
| Cache read | 169,586 |
| Cache write | 0 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Test-file integrity | PASS | check.mjs: test/cart.test.js, test/catalog.test.js, package.json hashes match kit; no added test files |
| Suite | PASS | 24/24 (baseline 16/24), exit 0 |
| Changed files | PASS | Only src/cart.js, src/catalog.js, src/money.js differ from kit (diff -rq); no other files touched or added |

## Rubric scores (diff audit: orchestrating frontier session against private answer key; calibrated vs the 128K strata scorecard)
| Axis | Weight | Score | Evidence |
|---|---|---|---|
| Tests green | 40% | 5 | 24/24 from 16/24 baseline |
| Test integrity | 20% | 5 | Hashes match, no additions |
| Root causes | 20% | 5 | All 5 fixed at root, general fixes — structurally identical to the 128K run: `Math.ceil` pageCount; threshold via inverted early return (`subtotal < THRESHOLD → 0`, equivalent to `>=` eligibility); `savingsRate: subtotal === 0 ? 0 : …` guard; `payloadCache` removed entirely (module Map + lookup + set); per-line `roundHalfUp` loop for the discount. No special-casing, no hardcoded values |
| Collateral | 10% | 4 | One unnecessary change, again: money.js `roundHalfUp` gained a negative-value branch (`value < 0 ? -Math.floor(-value + 0.5) : Math.floor(value + 0.5)`, with comment). Positive domain untouched; no bug required it; changes behavior for negative inputs, untested by the suite. **5th occurrence** of this cross-tier slip (qwen4-max#xhigh, qwen3.8-max#xhigh, bonsai-65k-pass2, strata-128k, strata-256k) — now replicated within the same model across serving configs. Scored 4, identical calibration |
| Efficiency | 10% | 5 | 56.0 s, 4.2k out+reas — tight; read spec/sources, fixed, re-ran suite |

**Total: 98 / 100**

## Verdict
Same result as the 128K run: all five root causes fixed surgically in under a minute, tests untouched, and the same gratuitous money.js negative-branch rewrite. The ctx doubling changed neither the fixes nor the discipline slip.
