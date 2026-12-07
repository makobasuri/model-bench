# Timing report — time and tokens per task per model

Source: `results/runs.jsonl` (all branches consolidated) + run-meta.json.
Times are wall-clock unless noted; tokens = output + reasoning. DNF rows
show time-to-failure, not time-to-solution. Scores from the scorecards.

## Task 01 — landing page (creative build)

| Model / config | Time | Tokens | Score /30 |
|---|---|---|---|
| qwen3.6-flash | **76.5 s** | 8,713 | 26 |
| qwen3.7-plus | 140.5 s | 8,225 | 26 |
| qwen3.8-flash#xhigh | 442.3 s | 38,459 | 24 |
| qwen4-max#xhigh | 499.2 s | 74,215 | **30** |
| bonsai-27b @ 65k (pass 1) | 789.6 s | 28,325 | 27 |
| bonsai-27b @ 65k (pass 2) | 1,164.1 s | 40,241 | 29 |
| deepseek-v4.1-flash | 822.9 s | 98,115 | **30** |
| bonsai-27b @ 55k (original) | 959.5 s | 30,531 | 29 |
| qwen3.8-max#xhigh | 1,042.5 s | 47,558 | 28 |

## Task 02 — debugging (bounded fix)

| Model / config | Time | Tokens | Score /100 |
|---|---|---|---|
| deepseek-v4.1-flash | **18.9 s** | 2,411 | **100** |
| qwen3.6-flash | 50.2 s | 3,134 | **100** |
| qwen3.7-plus | 65.5 s | 2,843 | **100** |
| qwen3.8-flash#xhigh | 90.7 s | 7,338 | **100** |
| qwen4-max#xhigh | 94.2 s | 9,317 | 98 |
| qwen3.8-max#xhigh | 205.2 s | 8,355 | 98 |
| bonsai-27b @ 55k | 292.7 s | 8,736 | **100** |
| bonsai-27b @ 65k (pass 1) | 218.0 s | 7,069 | **100** |
| bonsai-27b @ 65k (pass 2) | 238.9 s | 7,842 | 98 |

## Task 03 — extraction (long-horizon precision)

| Model / config | Time | Tokens | Score /100 |
|---|---|---|---|
| deepseek-v4.1-flash | **40.9 s** | 7,284 | **100** |
| qwen4-max#xhigh | 182.1 s | 21,986 | **100** |
| qwen3.8-flash#xhigh | 191.0 s | 15,120 | **100** |
| qwen3.6-flash | 285.3 s | 32,703 | **100** |
| qwen3.7-plus | 400.7 s | 23,519 | **100** |
| qwen3.8-max#xhigh | 675.2 s | 28,077 | **100** |
| bonsai bare @ 55k (original) | 1,619.5 s | 44,939 | ≈31 (crash) |
| bonsai guarded @ 55k (run 1) | 1,653.6 s | 47,630 | **100** |
| bonsai guarded @ 55k (rep2) | 1,070.0 s | 33,271 | DNF (crash) |
| bonsai guarded @ 55k (rep3) | 1,800.2 s | 56,603 | DNF (timeout, partial 60.4) |
| bonsai bare @ 55k (retry 1) | 1,800.2 s | 54,426 | DNF (timeout) |
| bonsai bare @ 55k (retry 2) | 1,824.7 s | 47,388 | DNF (timeout) |
| bonsai guarded @ 65k (run 1) | **≈1,490 s active**¹ | 58,243 | 90 (precision 100) |
| bonsai guarded @ 65k (pass 1 / r2) | 1,800.1 s | 49,702 | DNF (timeout, no output) |
| bonsai guarded @ 65k (pass 2 / r3) | 1,800.2 s | 55,756 | **100** (killed at cap AFTER completion) |

¹ Wall time 4,295.9 s includes a ~2,787 s host-sleep gap; active time
reconstructed from transcript timestamps. The monotonic kill-timer paused
during sleep, so the 30-min budget counted awake time only.

## Good-and-fast highlights

- **Debugging:** deepseek-v4.1-flash is the standout — perfect in 19 s /
  2.4k tokens. Every cloud model finished ≤205 s; bonsai perfect at 293 s
  (slowest, but free). The two 98s were discipline docks, not capability.
- **Extraction:** deepseek-v4.1-flash perfect in 41 s; qwen4-max#xhigh
  perfect in 182 s. Slowest cloud: qwen3.8-max#xhigh at 675 s (16× the
  fastest) for the same perfect score — reasoning effort spent on
  iteration, not accuracy. Bonsai's only perfect solves took ~25–28 min.
- **Creative build:** the quality/time frontier is qwen3.6-flash (76 s →
  26), qwen4-max#xhigh (499 s → 30), deepseek-v4.1-flash (823 s → 30).
  Bonsai sits at 960 s → 29: near-top quality, slowest, free.
  qwen3.8-flash#xhigh is the worst value cell: 442 s → 24 (slower AND
  lower than the 76 s default variant).
- **Local speed note:** the 65k+FA config decoded at ~39 tok/s vs ~29 at
  55k — bonsai's 65k T01 pass 1 (789.6 s) ran ~18% faster than its 55k
  original (959.5 s) with similar token count.

## Caveats

- Bonsai original-suite runs used `-ub 512` (faster prefill than the tuned
  `-ub 128`); later runs used the tuned config. Cross-config bonsai times
  are indicative, not controlled.
- 65k cells: q4_0 KV + `-fa` + spec off + `-b 128`; 55k cells: q4_0 KV,
  spec off, `-b 128` (retries) or `-ub 512` f16-era flags (original suite).
- n=1 per cloud cell; adjacent-score differences are noise (see FINDINGS).
- 65k batch complete (2 passes): T01 variance 27 vs 29 (790 s/28k vs
  1,164 s/40k tokens); T02 100 vs 98 (the money.js discipline slip);
  T03 quality 2/3 perfect but within-budget completion 1/3 — at 65k the
  crash mode disappeared (zero compaction failures) and the **time budget
  became the binding constraint**.
