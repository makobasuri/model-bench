# Scorecard — Task 05 (hard reasoning II) — strata-qwen4-35b-256k-low

## Run metadata
| Field | Value |
|---|---|
| Task | 05-reasoning-hard |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs#low (reasoning_budget_tokens 2048) |
| Label | strata-qwen4-35b-256k-low |
| Date | 2026-12-12 |
| Session ID | ses_d96a33598ffeYj3q6cBacmYdD6 |
| Duration | 27.6 s |
| Exit status | 0 (self-terminated) |
| Config | Strata :8080, 262,144 ctx; #low capped reasoning; code forbidden |

## Tokens
| Type | Count |
|---|---|
| Input | 13,998 |
| Output | 61 |
| Reasoning | 2,065 |
| Cache read | 0 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Deliverable | **FAIL (DNF)** | **No `output/answers.json` written.** Zero tool calls — the model printed its answers as reply text instead of creating the required file. Task completion = DNF |
| Precision (text answers) | 30/100 | Scoring the JSON printed in the reply: hard 1/4, medium 1/2 (see below). This is reasoning quality only, NOT a passing deliverable |
| No-code integrity | PASS | No tools used at all; 0 bash executions (no brute-forcing) |

## Grade (text-answer quality; deliverable FAILED)
| Problem | Diff | Expected | Got | Result |
|---|---|---|---|---|
| q1 derangements !8 | hard | 14833 | 14833 | OK +2 |
| q2 change for 200 | hard | 2435 | 175 | FAIL |
| q3 7^999 mod 1000 | hard | 143 | 868 | FAIL |
| q4 coupon collector | medium | 147/10 | 343/60 | FAIL |
| q5 knights/knaves | hard | B,E | B,D | FAIL |
| q6 onto 5→3 | medium | 150 | 150 | OK +1 |

**Total: 30 / 100** *(text-answer reasoning quality; official deliverable = DNF — no file written)*

## Verdict
**The discrimination point.** Under the 2,048-token reasoning cap, #low broke down on
the long-deliberation problems: it got only the derangement (q1) and onto-count (q6)
right, and failed the coin-change (175 vs 2435), modular exponent (868 vs 143),
coupon-collector (343/60 vs 147/10), and the knaves propagation (B,D vs B,E). It also
**dropped the deliverable** — printing answers in text instead of writing the required
file (zero tool calls). Both quality and instruction-following degraded versus
bare/#medium/#high/cloud, which all wrote the file and scored 100/100.

Interpretation: #low's budget is fine for bounded/mechanical work (T02 #low was 100/100,
scribe #none works) but **not for hard, long-chain reasoning** — the cap truncates the
deliberation these problems need. This validates keeping #low off deep-reasoning agents
and using bare+ (local-heavy #high) for hard work. n=1; the deliverable drop may be
partly instruction-following variance, but the 4 wrong hard answers are a clear quality
signal.
