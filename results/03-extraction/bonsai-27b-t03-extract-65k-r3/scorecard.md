# Scorecard — Task 03 — bonsai-27b + extract @ 65k — PASS 2 (r3): perfect output, cap overrun

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (agent: extract) |
| Config | 65,024 ctx, q4_0 KV, -fa, spec off, -b 128, reserve 12288 |
| Date | 2026-12-07 |
| Duration | 1,800.2 s — 30-min cap SIGTERM (exit 143) **after deliverables were complete** |
| Tokens | in 97,323 / out 55,756 / reas 0 / cacheRead 410,743 |

## Automated checks
- `validate.mjs` (scorer-run): **VALID**
- `score.mjs`: **100.0 / 100** — events 70/70, CSV 20/20 byte-exact, counts 10/10
- Zero compaction failures; model executed the validator itself (1×);
  persistent `extract.mjs` script used (state externalization)

## Rubric scores
| Axis | Weight | Points |
|---|---|---|
| Precision | 60% | 60 |
| Validator pass | 15% | 15 |
| Edge-case checklist | 15% | 15 |
| Self-validation discipline | 10% | 10 |

**Total: 100 / 100** — with the caveat that the session was killed at the cap
during post-completion checks (exit 143). The task work was done and correct;
termination discipline failed, not the extraction.

## Interpretation
Second perfect deliverable in the 65k sample (r1, r3), but only r1
self-terminated inside the budget. Quality reliability at 65k: 2/3 perfect;
within-budget completion: 1/3. Headroom removed the crash mode; the
time budget remains the binding constraint.
