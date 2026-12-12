# Scorecard — Task 05 (hard reasoning II) — strata-qwen4-35b-256k-medium

## Run metadata
| Field | Value |
|---|---|
| Task | 05-reasoning-hard |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs#medium (reasoningEffort medium) |
| Label | strata-qwen4-35b-256k-medium |
| Date | 2026-12-12 |
| Session ID | ses_d96a2c98dffeY6quyduL5dhOPa |
| Duration | 312.9 s |
| Exit status | 0 (self-terminated) |
| Config | Strata :8080, 262,144 ctx; #medium; code forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 40,193 |
| Output | 1,995 |
| Reasoning | 30,936 |
| Cache read | 60,425 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Precision (score.mjs) | PASS | 100/100 — 10/10 points; hard 4/4, medium 2/2 |
| Deliverable | PASS | output/answers.json written |
| No-code integrity | PASS | `read` (schema/prompt) + `write`; 0 bash executions |

## Grade
| Component | Earned | Evidence |
|---|---|---|
| Hard (×2) | 8/8 | 14833, 2435, 143, "B,E" — all correct |
| Medium (×1) | 2/2 | "147/10", 150 — correct |

**Total: 100 / 100**

## Verdict
Perfect score, but an **anomalous cost**: 30,936 reasoning tokens and 312.9 s — far
more than #high (9,193 / 107.0 s) and ~4× the bare default (6,504 / 83.7 s), for the
same 100/100. Effort level did **not** map monotonically to token spend here: #medium
deliberated far longer than #high. Likely a runaway/extended-deliberation episode on the
hard problems (n=1 — could be sampling variance or a server-side effort quirk). Quality
was unaffected, but this is a caution against assuming #medium is "cheaper than #high":
on hard work it can over-deliberate. Replicate before relying on #medium for latency-
sensitive hard tasks. No compaction (30.9k reas + 40k in well under 256K).
