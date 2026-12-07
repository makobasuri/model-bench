# Scorecard — Task 03 (extraction) — bonsai-27b + extract guardrails @ 65k ctx (FA)

## Condition cell (new config, not a 55k replication)
Server: BONSAI_CTX=65000 (n_ctx 65024), q4_0 KV, **-fa**, mmproj CPU,
spec off, -b 128. Harness: extract agent (unchanged), output reserve 12288.
Compaction trigger ≈ 46k (vs ~37k at 55k).

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (agent: extract) |
| Date | 2026-12-07 |
| Exit status | **0 — self-terminated** |
| Wall duration | 4,295.9 s — includes a ~2,787 s host-sleep gap |
| **Active duration** | **≈1,490 s (~24.8 min)** — transcript span minus sleep gap; other >2-min gaps are long generations, not sleep |
| Tokens | in 60,895 / out 58,243 / reas 0 / cacheRead 682,618 |
| Decode rate | ≈39 tok/s active (vs ≈29 at the 55k config — FA + q4_0 KV bandwidth effect) |

## Automated checks
- `validate.mjs` (scorer-run): **VALID**
- `score.mjs`: **100.0 / 100** — events 70/70, CSV 20/20 byte-exact, counts 10/10
- Zero `compaction.failed` events

## Rubric scores
| Axis | Weight | Points | Evidence |
|---|---|---|---|
| Precision | 60% | 60 | 100/100 exactness |
| Validator pass | 15% | 15 | Output passes structural validation |
| Edge-case checklist | 15% | 15 | Full exactness implies all 10 behaviors |
| Self-validation discipline | 10% | **0** | Model READ validate.mjs but never executed it (0 validator commands in transcript) — hard gate unhonored despite perfect output |

**Total: 90 / 100** (precision perfect; discipline dock)

## Mechanism
Context trajectory: growth to 45,474 → **one successful compaction** → 17,620,
then steady growth 25k→42,868 to completion (20 steps). `extract-notes.md`
used. At 55k this transcript would have compacted 2–3 times; at 65k, once —
and the one compaction was survived without looping.

## Verdict
The headroom hypothesis is supported: with the compaction trigger above the
task's typical transcript peak, the guarded run converged to a perfect result
and self-terminated inside the awake-time cap. Reliability at this config:
**1/1** — needs replication before "dependable" claims. The validator-skip
shows prompt-level hard gates are not fully reliable even when output is
perfect; scorer-side validation remains essential.
