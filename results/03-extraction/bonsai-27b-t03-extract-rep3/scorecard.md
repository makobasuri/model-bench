# Scorecard — Task 03 (extraction) — bonsai-27b + extract guardrails — REP 3: DNF (timeout, partial output)

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (agent: extract) |
| Date | 2026-12-07 |
| Duration | 1,800.2 s — 30-min cap SIGTERM (exit 143) |
| Tokens | in 66,201 / out 56,603 / reas 0 / cacheRead 480,936 |

## Result
Deliverables existed at cutoff; zero compaction failures. Both guardrail
artifacts were used this time: `extract-notes.md` AND persistent `parse.mjs`.
- `validate.mjs` (run by scorer): **VALID** (structural)
- `score.mjs`: **60.4 / 100** — events 54.5/70, CSV 5.9/20, counts 0/10
- Model never executed the validator itself (0 runs) — killed before the
  self-validation step.

## Rubric scores
| Axis | Weight | Points | Evidence |
|---|---|---|---|
| Precision | 60% | 36.2 | 60.4/100 × 0.6 |
| Validator pass (structural) | 15% | 15 | Output passes validate.mjs |
| Edge-case checklist | 15% | 6 | Partial: some formats/stacks correct; dedup + malformed counts wrong, CSV mostly wrong |
| Self-validation discipline | 10% | 0 | Validator never executed by the model |

**Total: ≈57 / 100 — recorded as timeout-DNF with partial output**

## Interpretation
The guardrail mechanisms engaged fully (notes + script + resume), and the run
was plausibly minutes from completion when the cap hit — 56.6k output tokens
in 30 min. Speed, not looping, was the binding constraint this time. Combined
with rep2's summary-length crash: guardrails improve outcomes but do not make
long-horizon runs dependable at this ctx/budget. Guarded tally: 1 perfect /
1 crash-DNF / 1 timeout-DNF-partial. Bare tally: 0/3.
