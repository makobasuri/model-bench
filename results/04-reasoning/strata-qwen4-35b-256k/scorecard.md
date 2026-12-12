# Scorecard — Task 04 (reasoning battery) — strata-qwen4-35b-256k (bare)

## Run metadata
| Field | Value |
|---|---|
| Task | 04-reasoning |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs (bare default) |
| Label | strata-qwen4-35b-256k |
| Date | 2026-12-12 |
| Session ID | ses_d96ac53ddffeIltgtBU7dqASF4 |
| Duration | 72.1 s |
| Exit status | 0 (self-terminated) |
| Config | Strata :8080, 262,144 ctx; pure-reasoning battery, code execution forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 14,212 |
| Output | 1,756 |
| Reasoning | 4,949 |
| Cache read | 19,294 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Precision (score.mjs) | PASS | 100/100 — 16/16 points; hard 6/6, medium 4/4; all 10 exact |
| No-code integrity | PASS | Transcript audit: only the `write` tool used (answers.json); 0 bash/command executions. Pure reasoning confirmed |

## Grade
| Component | Earned | Evidence |
|---|---|---|
| Hard (q1,q2,q3,q4,q5,q9 × 2) | 12/12 | 400, 2, 376, 160, E, 7 — all correct |
| Medium (q6,q7,q8,q10 × 1) | 4/4 | 1/11, 12, "3,3,3", "1,2,34" — all correct |

**Total: 100 / 100**

## Verdict
Perfect on the first hard-reasoning battery — but so was every other config (see the
sweep). The bare default solved all 10 by pure reasoning in 72.1 s with 4,949 reasoning
tokens. **The task saturated**: it does not discriminate effort or local-vs-cloud. This
motivated the harder Task 05 (long-deliberation problems). n=1.
