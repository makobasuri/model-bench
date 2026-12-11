# Model × Task comparison matrix

Suite completed 2026-12-06/07. 7 models × 3 tasks = 21 runs (deepseek-v4-pro skipped at final gate; qwen3.8-flash#low and qwen4-max#high trimmed at pilot gate), plus bonsai guardrail experiments on task 03. Scores: task 01 /30 (rubric), task 02 /100 (weighted rubric), task 03 /100 (weighted rubric incl. private exactness grader). Wall-clock and tokens are sums over the 3 runs; tokens = output + reasoning.

**Interpretation first:** see [FINDINGS.md](../FINDINGS.md) — adjacent page scores (24–30) are within n=1 noise; the signal is in categorical failures, discipline slips, and speed/cost spreads.

| Model | Task 01 /30 | Task 02 /100 | Task 03 /100 | Wall-clock (3 runs) | Tokens out+reasoning (3 runs) | Notes |
|---|---|---|---|---|---|---|
| bonsai-27b (local) | 29 | 100 | ≈31 | 2,871.7 s | 84,206 | Exceptional bounded work; T03 context exhaustion (compaction failed), final parser handled 1 of 3 timestamp formats, never ran validator |
| qwen3.6-flash | 26 | 100 | 100 | 412.0 s | 44,550 | Clean-simple page, one copy contradiction; flawless elsewhere |
| qwen3.8-flash-xhigh | 24 | 100 | 100 | 724.0 s | 60,917 | Rich design but 320px toggle overflow, JS-off dead zone, placeholder residue |
| qwen3.7-plus | 26 | 100 | 100 | 606.7 s | 34,587 | Minimalism executed well, zero bugs; leanest cloud token budget |
| qwen3.8-max-xhigh | 28 | 98 | 100 | 1,922.9 s | 83,990 | Top-tier design; 320px toggle overflow + SMIL/reduced-motion + JS-off nav gaps; gratuitous money.js edit |
| qwen4-max-xhigh | 30 | 98 | 100 | 775.5 s | 105,518 | Flawless 8-interaction page; same gratuitous money.js edit |
| deepseek-v4.1-flash | 30 | 100 | 100 | 882.7 s | 107,810 | Suite surprise: flagship-grade page, fastest debug solve (19 s) and fastest perfect extraction (41 s); slowest T01 |
| bonsai-27b + extract guardrails | — | — | **100 / DNF-crash / ≈57-DNF** (3 T03 runs) | 4,523.8 s (3 runs) | 137,504 (3 runs) | Experiment cells: same model/server/ctx as failed bare runs; agent prompt the only variable. Run 1 perfect (self-terminated, 2 compactions survived via persistent script); rep2 crash (summary > 12288 reserve); rep3 timeout with partial output (both guardrail artifacts used). Guarded reliability 1/3 vs bare 0/3 |
| bonsai-27b + extract @ 65k ctx (FA) | — | — | **90** (precision 100; T03 only) | ≈1,490 s active (sleep-corrected) | 58,243 (T03) | New condition cell: -fa freed VRAM for 65k q4_0 KV; trigger ~46k. One compaction survived, self-terminated, ~39 tok/s. Validator read-not-run → discipline dock. Reliability at this config 1/1, replication pending |
| bonsai-27b @ 65k (2-pass batch) | 27 / 29 | 100 / 98 | DNF / **100**‡ | T01: 790+1,164 s; T02: 218+239 s; T03: 2×1,800 s | 196,935 (6 runs) | Variance sample at 65k: page ambition varies (27 vs 29), aria bug gone in both; T02 pass 2 made the same money.js slip as both cloud max models; T03 quality 2/3 perfect, within-budget 1/3, zero compaction crashes — time budget is the binding constraint. ‡r3 killed at cap after deliverables complete |
| strata-qwen4-35b (local, 2026-12-11) | **30** | 98 | **100** | 652.7 s | 62,369 | Qwen4-35B-A3B UD-IQ4_XS via Strata, 128K ctx, bare default agent, n=1. Flawless page (both recurring local defects absent: 320px toggle overflow, JS-off blackout); all 5 bugs fixed in 59.6 s with the same gratuitous money.js edit as the cloud max models (4th occurrence); **byte-perfect extraction, self-validated, self-terminated in 226.9 s** — the task bonsai bare never solved (0/3). No compaction needed. Replication pending |

## Bonsai placement verdict

**On bounded tasks, the ternary-quantized local 27B performs at frontier level; its gap is operational, not capability.**
- Creative build (T01): 29/30 — above its own generation's frontier (qwen3.8-max#xhigh, 28), above the mid-tier peer anchor (qwen3.7-plus, 26) and both flash models; below only the two flawless 30s. One inverted-aria bug was its sole defect.
- Debugging (T02): 100/100 — tied with the best; all 5 root causes fixed surgically, tests untouched. Only the two max#xhigh models scored lower (98, gratuitous edits).
- Long-horizon precision (T03): ≈31/100 — the suite's only failure. 27 minutes of iteration exhausted its ~42k effective context (auto-compaction crashed); the final parser silently dropped 2 of 3 timestamp formats and it never ran the provided validator. **Follow-up experiments:** raising the harness output reserve (8192→12288) eliminated the compaction crash — compaction then succeeded repeatedly — but two 30-minute retries (under both `-ub 512` and the tuned `-ub 128` configs) still produced no deliverable (timeout DNFs): the model re-diagnosed in loops, losing working state at each compaction. The failure is therefore behavioral (long-horizon iteration discipline + context-state loss), not merely a serving-config artifact.
- Net: quantization preserved capability remarkably well. What the local setup cannot currently give it is the context headroom and iteration budget for long multi-turn tasks — a harness/serving limit as much as a model limit. **Mitigation demonstrated, not dependable:** with the extract agent's guardrails, one T03 run scored 100/100, but replications went 1/3 (crash-DNF, timeout-DNF with partial ≈57) vs bare 0/3. Scaffolding raises the ceiling; it does not guarantee completion at this ctx. Keep cloud escalation for long-horizon work. Speed is the other cost: 47.9 min total vs 6.9–32 min for cloud models.

## Per-task observations

- **T01 separates tiers by robustness engineering, not ambition.** The 28+ tier all had dual type systems, particle canvas, and a11y fallbacks; what docked points were concrete defects. A 320px fixed-flex toggle overflow recurred across Qwen tiers (flash#xhigh 24, 3.8-max 28) — a shared blind spot. Max reasoning effort did not guarantee robustness (flash#xhigh scored below default-variant 3.6-flash).
- **T02 saturates at the top.** All 7 models fixed all 5 bugs with tests untouched; differentiation came only from collateral discipline and speed (19 s → 293 s). The unnecessary money.js rewrite appeared in **three** models (qwen4-max#xhigh, qwen3.8-max#xhigh, and bonsai's 65k pass 2) — a cross-tier "improve while at it" temptation, not a capability marker. Value of the task: exposing failure modes and discipline, not capability ranking.
- **Run-to-run variance (bonsai 65k two-pass sample):** page 27 vs 29 (design ambition differs; the 55k aria bug recurred in neither), debugging 100 vs 98 (the discipline slip), T03 DNF vs perfect. Modest spreads on subjective axes, categorical flips on the long-horizon task — supporting both the n=1 noise framing and the reliability concern.
- **T03 is the sharpest separator.** Six perfect cloud solves vs one local context-exhaustion failure. Efficiency varied 17× among perfect solves (deepseek 41 s/7.3k tokens vs 3.8-max 675 s/28k). Self-validation discipline was universal among cloud models (validator executed 1–2× every time).
- **Cross-family note:** deepseek-v4.1-flash (small tier) matched the flagship's perfect page and beat everything on speed — family/generation labels predicted less than tier pricing did.

## Fairness disclosures

- Kit authorship: qwen3.8-max#xhigh authored the T02/T03 kits; bonsai-27b authored the T01 prompt. All benchmark runs were fresh sessions with no memory of authorship; no shortcut advantage observed (3.8-max's T03 was the suite's slowest solve).
- Reviewers: T01 pages for bonsai and qwen3.6-flash were scored by the orchestrating flagship session; the remaining five by a delegated flash-tier reviewer calibrated against those two anchors. T02 diff audits by a local-model reviewer against the private answer key; T01/T03 automated checks objective.
- Local-model timing includes KV-cache nonce per run; cloud runs sequential per block. One run (bonsai T03) ended in harness context-compaction failure — scored on produced output, failure recorded.
- Serving-config drift: all bonsai runs except the final retry used `-ub 512` (faster prefill than the tuned `-ub 128` sweet spot) due to a startup-script oversight; local wall-clock numbers carry this caveat. The final retry ran under the tuned config.
