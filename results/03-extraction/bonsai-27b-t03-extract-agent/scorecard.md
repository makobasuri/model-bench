# Scorecard — Task 03 (extraction) — bonsai-27b WITH extract-agent guardrails

## Experiment context
Same model, task, server (55,040 ctx, f16 KV, -ub 128), and harness reserve
(12288) as the failed retries — the ONLY variable is the agent prompt:
`--agent extract` (iteration brake, progress-notes/resume discipline, hard
validation gate, script-first method). Bare default-agent runs: ≈31/100
(crash), DNF, DNF.

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (agent: extract) |
| Date | 2026-12-06 |
| Duration | 1,653.6 s (27.6 min) — **self-terminated, exit 0** |
| Tokens | in 70,466 / out 47,630 / reas 0 / cacheRead 494,270 |

## Automated checks
- `validate.mjs`: **VALID** (executed by the model — hard gate satisfied)
- `score.mjs`: **100.0 / 100** — events 70/70 (156/156 exact), CSV 20/20 byte-exact, counts 10/10

## Rubric scores
| Axis | Weight | Points |
|---|---|---|
| Precision | 60% | 60 |
| Validator pass | 15% | 15 |
| Edge-case checklist | 15% | 15 |
| Self-validation discipline | 10% | 10 |

**Total: 100 / 100**

## Mechanism analysis (why it worked)
- Context trajectory shows **two compactions survived without looping**:
  36.9k→12.3k and 38.8k→13.7k resets, then steady growth 17k→35k to completion
  (18 steps). The bare runs reset and re-diagnosed from scratch; this run
  resumed and converged.
- No notes file was created — instead the model wrote a persistent
  `parse.mjs` script (the extract agent's script-first rule). **The script
  externalized the working state**: it survived compaction on disk, so the
  model extended/re-ran it instead of re-deriving the parser.
- The iteration brake never needed to fire; the validator was run before
  finishing.

## Verdict
**Guardrails convert the triple failure into a perfect solve.** Bonsai's T03
gap is operational (bare-agent scaffolding), not an irreducible capability
limit: with the extract agent's discipline it matches every cloud model's
100/100. The official bare-run score (≈31) stands as the default-agent
measurement; this cell documents the mitigated configuration.
