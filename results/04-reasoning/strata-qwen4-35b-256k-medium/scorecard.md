# Scorecard — Task 04 (reasoning battery) — strata-qwen4-35b-256k-medium

## Run metadata
| Field | Value |
|---|---|
| Task | 04-reasoning |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs#medium |
| Label | strata-qwen4-35b-256k-medium |
| Date | 2026-12-12 |
| Session ID | ses_d96aac516ffe4c7W6fB1B7621y |
| Duration | 41.2 s |
| Exit status | 0 (self-terminated) |
| Config | Strata :8080, 262,144 ctx; #medium (reasoningEffort medium); code forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 14,210 |
| Output | 1,184 |
| Reasoning | 2,341 |
| Cache read | 17,537 |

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
Perfect, mid-gradient (2,341 reasoning tokens, 41.2 s). Identical quality to every other
config. Confirms the battery saturated across the effort range. n=1.
