# Scorecard — Task 05 (hard reasoning II) — strata-qwen4-35b-256k (bare)

## Run metadata
| Field | Value |
|---|---|
| Task | 05-reasoning-hard |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs (bare default) |
| Label | strata-qwen4-35b-256k |
| Date | 2026-12-12 |
| Session ID | ses_d96a47c89ffebxvIXEnonfeWkn |
| Duration | 83.7 s |
| Exit status | 0 (self-terminated) |
| Config | Strata :8080, 262,144 ctx; long-deliberation battery, code forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 16,943 |
| Output | 1,664 |
| Reasoning | 6,504 |
| Cache read | 19,016 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Precision (score.mjs) | PASS | 100/100 — 10/10 points; hard 4/4, medium 2/2 |
| Deliverable | PASS | output/answers.json written (write tool) |
| No-code integrity | PASS | Only `write` tool; 0 bash/command executions |

## Grade
| Component | Earned | Evidence |
|---|---|---|
| Hard (q1,q2,q3,q5 × 2) | 8/8 | 14833 (!8), 2435 (change-200), 143 (7^999 mod 1000), "B,E" (knaves) — all correct |
| Medium (q4,q6 × 1) | 2/2 | "147/10" (coupon collector), 150 (onto 5→3) — correct |

**Total: 100 / 100**

## Verdict
The bare default solved every long-deliberation problem correctly — including the
coin-change count (2435), the modular exponent (143), and the unique-solution
knights-and-knaves (B,E) — at default effort, matching the cloud anchor. Local
reasoning is at frontier parity on hard discrete reasoning, not just bounded tasks.
Faster (83.7 s) and leaner (6,504 reas) than #high for the same perfect score. n=1.
