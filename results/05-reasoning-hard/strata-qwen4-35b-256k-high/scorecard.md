# Scorecard — Task 05 (hard reasoning II) — strata-qwen4-35b-256k-high

## Run metadata
| Field | Value |
|---|---|
| Task | 05-reasoning-hard |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs#high (local effort ceiling; the local-heavy model) |
| Label | strata-qwen4-35b-256k-high |
| Date | 2026-12-12 |
| Session ID | ses_d969e02dcffeaXPMAK1foM0RRl |
| Duration | 107.0 s |
| Exit status | 0 (self-terminated) |
| Config | Strata :8080, 262,144 ctx; #high; code forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 9,261 |
| Output | 2,151 |
| Reasoning | 9,193 |
| Cache read | 55,448 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Precision (score.mjs) | PASS | 100/100 — 10/10 points; hard 4/4, medium 2/2 |
| Deliverable | PASS | output/answers.json written |
| No-code integrity | PASS | `read` + `write`; 0 bash executions |

## Grade
| Component | Earned | Evidence |
|---|---|---|
| Hard (×2) | 8/8 | 14833, 2435, 143, "B,E" — all correct |
| Medium (×1) | 2/2 | "147/10", 150 — correct |

**Total: 100 / 100**

## Verdict
The local effort ceiling (#high, the `local-heavy` setting) aced the hard battery,
matching the cloud anchor — confirming local-heavy is a capable deep-reasoning fallback.
But note: the **bare default also scored 100/100** here, faster (83.7 s vs 107.0 s) and
leaner (6,504 vs 9,193 reas). So #high buys no quality over bare on this task; it is the
conservative "maximum deliberation" choice, not a necessity. The config that actually
failed was #low (capped), not bare. local-heavy could reasonably run bare; #high is kept
as the safe deep-reasoning default for a fallback whose job is to be thorough. n=1.
