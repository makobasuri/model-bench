# Scorecard — Task 04 (reasoning battery) — strata-qwen4-35b-256k-low

## Run metadata
| Field | Value |
|---|---|
| Task | 04-reasoning |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs#low |
| Label | strata-qwen4-35b-256k-low |
| Date | 2026-12-12 |
| Session ID | ses_d96ab39f9ffeu8ZZhDBfveh0bf |
| Duration | 29.9 s |
| Exit status | 0 (self-terminated) |
| Config | Strata :8080, 262,144 ctx; #low (reasoning_budget_tokens 2048); code forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 14,213 |
| Output | 914 |
| Reasoning | 1,226 |
| Cache read | 15,565 |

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
Perfect with the **lowest** reasoning budget (1,226 tokens total, ~122/problem) and the
**fastest** wall time (29.9 s) of the whole sweep — faster even than the cloud anchor
(50.2 s). The 2,048-token cap did not bind on these problems. Key saturation evidence:
reduced reasoning matched bare/#medium/#high/cloud exactly. Effort bought nothing here.
n=1.
