# Scorecard — Task 04 (reasoning battery) — strata-qwen4-35b-256k-high

## Run metadata
| Field | Value |
|---|---|
| Task | 04-reasoning |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs#high |
| Label | strata-qwen4-35b-256k-high |
| Date | 2026-12-12 |
| Session ID | ses_d96aa2418fferCgpaaT3AgadpT |
| Duration | 71.4 s |
| Exit status | 0 (self-terminated) |
| Config | Strata :8080, 262,144 ctx; #high (reasoningEffort high, local ceiling); code forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 9,191 |
| Output | 1,473 |
| Reasoning | 5,640 |
| Cache read | 26,196 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Precision (score.mjs) | PASS | 100/100 — 16/16 points; hard 6/6, medium 4/4; all 10 exact |
| No-code integrity | PASS | Only `write` tool used; 0 bash/command executions |

## Grade
| Component | Earned | Evidence |
|---|---|---|
| Hard (×2) | 12/12 | 400, 2, 376, 160, E, 7 — all correct |
| Medium (×1) | 4/4 | 1/11, 12, "3,3,3", "1,2,34" — all correct |

**Total: 100 / 100**

## Verdict
Perfect at the local effort ceiling (#high), with the **most** reasoning tokens (5,640)
and near-slowest wall (71.4 s) — yet the same 100/100 as #low at 1,226 tokens / 29.9 s.
On this battery, maximum effort was pure cost (2.4× the time, 4.6× the reasoning) for zero
quality gain. This is the central saturation result: effort does not buy quality on
discrete reasoning the model already solves. Whether #high helps on *harder* work is
probed by Task 05. n=1.
