# Scorecard — Task 05 (hard reasoning II) — qwen4-max-xhigh (cloud anchor)

## Run metadata
| Field | Value |
|---|---|
| Task | 05-reasoning-hard |
| Model ID | alibaba-token-plan/qwen4-max#xhigh (cloud frontier anchor, the `heavy` model) |
| Label | qwen4-max-xhigh |
| Date | 2026-12-12 |
| Session ID | ses_d969c60adffeCTzAHT4Y71WwOj |
| Duration | 95.2 s |
| Exit status | 0 (self-terminated) |
| Config | Cloud frontier, max effort; same kit/rules; code forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 13 |
| Output | 2,034 |
| Reasoning | 8,231 |
| Cache read | 13,893 |
| Cache write | 24,078 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Precision (score.mjs) | PASS | 100/100 — 10/10 points; hard 4/4, medium 2/2 |
| Deliverable | PASS | output/answers.json written |
| No-code integrity | PASS | Only `write` tool; 0 bash executions |

## Grade
| Component | Earned | Evidence |
|---|---|---|
| Hard (×2) | 8/8 | 14833, 2435, 143, "B,E" — all correct |
| Medium (×1) | 2/2 | "147/10", 150 — correct |

**Total: 100 / 100**

## Verdict
The cloud frontier anchor scored 100/100 — identical to local bare/#medium/#high. On
hard long-deliberation reasoning the local quantized 35B-A3B is at **full parity** with
the cloud flagship at default effort and above. The only config that fell short was
local #low (capped budget): 30/100 text quality + no deliverable. The cloud anchor was
slower than local bare (95.2 s vs 83.7 s) and comparable to #high (107.0 s). Conclusion:
the local/cloud gap is **not** discrete reasoning capability — it lies elsewhere
(parallelism: local is single-slot; and dimensions these batteries don't probe). n=1.
