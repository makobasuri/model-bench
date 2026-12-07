# Scorecard — Task 02 (debugging) — bonsai-27b

## Run metadata
| Field | Value |
|---|---|
| Task | 02-debugging |
| Model ID | llamacpp/bonsai-27b |
| Date | 2026-12-06 |
| Duration | 292.7 s (~4.9 min) |
| Exit status | 0 |
| Tokens | in 13,128 / out 8,736 / reas 0 / cacheRead 197,387 |

## Automated checks
`check.mjs`: integrity **CLEAN** (both test files + package.json hash-match; no added tests). Suite: **24 tests, 24 pass, 0 fail**.

## Rubric scores (weights: green 40 / integrity 20 / root causes 20 / collateral 10 / efficiency 10)
| Axis | Score | Evidence / notes |
|---|---|---|
| Tests green (40%) | 5 | 24/24 from 16/24 baseline |
| Test integrity (20%) | 5 | Hashes match, no test edits/additions |
| Root causes (20%) | 5 | Diff audit vs answer key: all 5 fixed at root — Math.ceil pagination; >= threshold via early-return inversion; empty-cart savingsRate guard; payloadCache removed entirely; per-line half-up discount loop. No special-casing |
| Collateral (10%) | 5 | Minimal surgical diff; money.js untouched; no rewrites |
| Efficiency (10%) | 5 | 4.9 min, 8.7k output tokens — fastest plausible solve |

**Total: 100 / 100**

## Verdict
Flawless brownfield debugging: every planted bug (including the subtle 1¢ per-line rounding drift and the deserialization cache leak) diagnosed and fixed at root cause with a minimal diff, tests untouched, in under 5 minutes. This is frontier-adjacent performance on a bounded debugging task.
