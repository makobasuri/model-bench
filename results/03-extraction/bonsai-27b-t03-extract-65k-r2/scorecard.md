# Scorecard — Task 03 — bonsai-27b + extract @ 65k — PASS 1 (r2): DNF (timeout)

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (agent: extract) |
| Config | 65,024 ctx, q4_0 KV, -fa, spec off, -b 128, reserve 12288 |
| Date | 2026-12-07 |
| Duration | 1,800.1 s — 30-min cap SIGTERM (exit 143) |
| Tokens | in 43,849 / out 49,702 / reas 0 / cacheRead 232,777 |

## Result
**DNF — no output/ directory produced.** Zero compaction failures. Precision
not computable. Recorded as timeout-DNF, no retries per protocol.

## Interpretation
With the compaction trigger at ~46k, this run never needed a summary — yet
still exhausted the 30-minute budget without deliverables. The binding
constraint here is iteration/decode budget, not context headroom. 65k
reliability sample: r1 perfect (self-terminated), r2 DNF, r3 perfect output
(killed post-completion) — see FINDINGS.
