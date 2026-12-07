# Experiment record — Task 03 retry — bonsai-27b (output-reserve fix)

## Setup
- Change: `limit.output` 8192 → 12288 in .opencode/opencode.json (server ctx unchanged at 55,040). Compaction trigger drops to ~37k; summary gets 12k room.
- Hypothesis: original run's `compaction.failed` crash was the summary hitting the 8192 output reserve, not server ctx overflow.
- Run: label bonsai-27b-t03-retry, 30-min timeout, unique nonce.

## Result: crash PREVENTED, task still FAILED (DNF)
- exit 143 = runner timeout SIGTERM at 1,800 s; session was alive, no error events.
- Context trajectory per step (input+cacheRead): 14,064 → 26,093 → 38,428 → **13,264** → 17,965 → 27,160 → **13,370** → 14,335 → 26,394. Two+ successful compactions (sharp resets), zero `compaction.failed`.
- Tokens: in 55,709 / out 54,426 / cacheRead 221,981 (low cache reuse = prefix breaks at compaction, as expected).
- **No output/ directory ever created.** Final commands still diagnostic (line-ending checks, directory listings). 9 steps in 30 min (~3.3 min/step, ~6k output/step in large inline scripts).
- Precision score: not computable (score.mjs exit 2, missing output) → DNF, 0 produced.

## Interpretation
1. The harness-config hypothesis is CONFIRMED: raising the output reserve lets compaction complete; the crash does not recur.
2. The task failure is BEHAVIORAL, not merely the crash: with crash-free compaction, bonsai loops through re-diagnosis, loses working state at each compaction, and never converges to a deliverable within 30 min.
3. The original ≈31/100 stands as the official score (this retry is a supplementary experiment under changed config, not a replacement). The placement verdict sharpens: bonsai's T03 gap is long-horizon iteration discipline + context-state loss, only partly a serving-config artifact.
4. Remaining lever (host-side, untested): KV-cache quantization (-ctk q8_0 -ctv q8_0) + larger ctx → fewer/no compactions → less state loss. Requires host restart; 8 GB VRAM cliff documented at plain ctx 56000.
