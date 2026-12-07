# Experiment record — Task 03 retry #2 — bonsai-27b (tuned sweet-spot config)

## Setup
- Server: BONSAI_CTX=55000 (n_ctx 55040), **-ub 128** (the documented sweet spot;
  previous runs had -ub 512 due to startup-script drift), f16 KV (no quantization).
- Harness: limit.output 12288 (compaction fix from retry #1 retained).
- 30-minute cap (user-requested; enforced via scheduled kill at elapsed 30 min).

## Result: DNF — behavioral finding replicated
- exit 143 (SIGTERM at cap), duration 1,824.7 s. Zero `compaction.failed` events.
- Tokens: in 65,809 / out 47,388 / cacheRead 213,810 (low cache reuse = prefix
  breaks at compaction, same signature as retry #1).
- **No output/ directory created.** Final commands at the 30-min mark were still
  first-step diagnostics (`wc -l input/server.log`, `ls`) — the model was
  re-starting its investigation from scratch, consistent with compaction
  wiping working state.

## Conclusion (three runs, two configs)
| Run | Config | Crash? | Deliverable? |
|---|---|---|---|
| Original | -ub 512, reserve 8192 | YES (compaction.failed) | Wrong output, ≈31/100 |
| Retry #1 | -ub 512, reserve 12288 | No | None (DNF 30 min) |
| Retry #2 | -ub 128, reserve 12288 | No | None (DNF 30 min) |

The crash was configurational (fixed); the non-convergence is behavioral and
replicates across batch settings: compaction state-loss → re-diagnosis loop.
Remaining untested lever: larger ctx + quantized KV (fewer/no compactions).
Official bonsai T03 score stands at ≈31/100 from the original run.
