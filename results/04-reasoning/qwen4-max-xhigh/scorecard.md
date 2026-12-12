# Scorecard — Task 04 (reasoning battery) — qwen4-max-xhigh (cloud anchor)

## Run metadata
| Field | Value |
|---|---|
| Task | 04-reasoning |
| Model ID | alibaba-token-plan/qwen4-max#xhigh (cloud frontier anchor, the `heavy` model) |
| Label | qwen4-max-xhigh |
| Date | 2026-12-12 |
| Session ID | ses_d96a90d03ffeJfYaSsUeuOD6nZ |
| Duration | 50.2 s |
| Exit status | 0 (self-terminated) |
| Config | Cloud frontier, max effort; same kit/rules; code forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 13 |
| Output | 1,340 |
| Reasoning | 3,521 |
| Cache read | 14,080 |
| Cache write | 18,846 |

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
The cloud frontier anchor also scored a perfect 100/100 — identical to every local
config. On this battery the local quantized 35B-A3B is at **full parity** with the cloud
flagship, at every effort level down to #low. The anchor was slower (50.2 s) than local
#low (29.9 s) and #medium (41.2 s). The battery saturated and cannot rank local vs cloud;
Task 05 escalates difficulty to find the ceiling. n=1.
