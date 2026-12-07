# Scorecard — Task 03 (extraction) — bonsai-27b + extract guardrails — REP 2: DNF (crash)

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (agent: extract) |
| Date | 2026-12-07 |
| Duration | 1,070.0 s (17.8 min) |
| Exit status | 1 — `compaction.failed: Compaction summary reached the output token limit` (the 12288 reserve) |
| Tokens | in 37,012 / out 33,271 / reas 0 / cacheRead 175,600 |

## Result
**DNF — no output/ produced.** Precision not computable (score.mjs exit 2).
Validator never reached. Rubric total: 0/100, recorded as DNF-crash, not a
scored capability failure.

## Interpretation
The guardrail configuration is NOT crash-proof: the first guarded run
survived two compactions (summaries fit within 12288), but this run's
compaction summary exceeded the reserve and crashed. Guardrails address the
behavioral loop, not the summary-length configurational limit. Reliability
picture after this run: guarded 1 success / 1 crash-DNF; bare 0/3.

Possible further mitigations (NOT applied — experiment conditions frozen):
larger output reserve, or shorter transcripts via more aggressive
checkpointing. No retries per experiment protocol.
