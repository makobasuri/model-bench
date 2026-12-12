# Findings — a worked example (7-model suite + guardrail experiments, 2026-12-06/07)

Read this as a **case study in interpretation**, not a leaderboard. Every cell
is n=1. The close scores are mostly noise; the categorical and operational
differences are the findings that transfer. Full data: `scoring/matrix.md`;
per-run evidence: `results/<task>/<label>/` in this repo (on `main`).

## The lineup

A ternary-quantized local 27B (bonsai-27b, a qwen3.8-27B derivative served on
a consumer 8 GB GPU) against six cloud models spanning small/mid/frontier
tiers, including a cross-family small model. Two planned models were trimmed
for budget; one cross-family frontier model was skipped.

## Headline findings (the ones that are NOT noise)

1. **The local model's failure was categorical, and its diagnosis matters.**
   bonsai scored 29/30 (creative) and 100/100 (debugging) — frontier-adjacent —
   but failed extraction (≈31/100, then DNF on retry) while all six cloud
   models scored 100. Diagnosis journey:
   - First run crashed with `compaction.failed` (summary hit the harness's
     8192-token output reserve). Raising the reserve to 12288 **eliminated the
     crash** — compaction then succeeded repeatedly.
   - With crashes gone, the model **still** never converged: each compaction
     wiped working state and it looped back into re-diagnosis until timeout.
     Replicated in a second 30-min retry under the tuned serving config
     (`-ub 128`): zero crashes, zero deliverable, still running first-step
     diagnostics at the cutoff.
   - Conclusion: a configurational failure was masking a behavioral one.
     Local-model evaluators should separate these before scoring capability.
   - **Resolution (partial):** running the same task through the `extract`
     agent (iteration brake, resume-don't-restart discipline, hard validation
     gate, script-first method) produced a **perfect 100/100, self-terminated** —
     two compactions survived without looping, because the model's persistent
     parser script externalized working state on disk. Replication: 1/3
     perfect (one crash-DNF, one timeout-DNF with partial output). See
     finding 7.
2. **Speed/cost spread at equal quality: 5–17×.** All cloud models aced
   debugging; solve times ranged 19 s → 293 s and token budgets 2.4k → 9.3k.
   Perfect extractions ranged 41 s/7.3k tokens → 675 s/28k. For agent
   rosters, this is the decision-relevant axis once quality ties.
3. **A "small" cross-family model matched the flagship.** deepseek-v4.1-flash
   scored 30/100/100 with the suite's fastest debugging and extraction solves.
   Tier labels and generation numbers predicted less than measured behavior.
4. **Max reasoning effort produced *worse* creative output than a default
   variant** (qwen3.8-flash#xhigh 24/30 vs qwen3.6-flash 26/30): real 320px
   overflow, a JS-off dead zone, placeholder residue. Reasoning bought
   debugging correctness, not robustness. Measure variants; don't assume.
5. **A shared blind spot recurred across tiers:** fixed-flex toggle rows
   overflowing at 320px, masked by `overflow-x:hidden`, appeared in two
   different Qwen models' pages. Automated self-containment scans did not
   catch it; rubric review did.
6. **The search for a "worse than local" model found nothing reachable.**
   The provider plan's floor beat the local model overall, and genuinely weak
   models (old 3B/8B generations) sit on providers requiring separate keys.
   Free-tier usage limits also censored several probe runs mid-task —
   infrastructure censorship must be distinguished from capability failure
   before scoring (recorded as CENSORED, not failed). Free-tier allowances
   can be effectively **daily**, so free-tier cells may need day-spaced
   scheduling to complete.
7. **Prompt-level guardrails enabled a perfect solve — but reliability did
   not replicate.** Same model, task, server, and context; the only variable
   was the agent prompt. Bare default-agent T03 runs: ≈31/100 (crash), DNF,
   DNF (0/3). With the extract agent's discipline (iteration brake,
   resume-don't-restart, hard validation gate, script-first method):
   **run 1: 100/100, exit 0, self-terminated at 27.6 min** — two compactions
   survived because the persistent parser script externalized working state
   on disk. Replications under identical conditions: **run 2: crash-DNF**
   (compaction summary exceeded even the raised 12288 output reserve —
   guardrails cannot bound summary length); **run 3: timeout-DNF with partial
   output (60.4/100 exactness)** — both guardrail artifacts used (notes file +
   script), zero crashes, killed at the 30-min cap plausibly minutes from
   completion; speed was the binding constraint. **Guarded tally: 1/3 perfect.**
   For local-model operators the qualified lesson stands: *scaffolding around
   a small model can matter more than its raw scores* — it raised the ceiling
   from "never correct" to "perfect once" — but it is not a dependability
   guarantee at tight context budgets. Benchmark bare and roster agents
   separately, externalize working state to files, keep iteration brakes and
   cloud escalation for long-horizon work, and treat summary-length limits
   and wall-clock budgets as first-class failure modes.
   **Headroom follow-up (2026-12-07):** flash attention freed enough VRAM for
   65k ctx at q4_0 KV (compaction trigger ~46k, above the task's transcript
   peak). Under that config the guarded run scored **precision 100/100
   (90/100 rubric — validator read but not executed)**, survived its single
   compaction without looping, and self-terminated in ~25 min active
   (~39 tok/s decode vs ~29 at 55k). The headroom hypothesis is supported;
   reliability at 65k is 1/1 so far — replication pending. Note: a
   host-sleep gap inflated wall time; active time was reconstructed from
   transcript timestamps.
   **Replications (2026-12-07, 2 more guarded runs at 65k):** zero
   compaction crashes in all three 65k runs — the crash mode is gone.
   Quality: 2/3 perfect deliverables (run 1 and pass 2 both precision 100;
   pass 2 was killed at the 30-min cap *after* completing and validating its
   output). Pass 1 timed out with no output. **Within-budget completion:
   1/3.** Headroom converted the failure mode from crashes/loops into a
   pure time-budget problem: at ~39 tok/s with speculative decoding off,
   some runs converge inside 30 min and some don't. The remaining levers
   are decode speed (MTP — currently crashes on enable, undiagnosed) or a
   larger time budget, not more context.

## The scores (with noise framing)

| Model | Page /30 | Debug /100 | Extract /100 | Wall (3 runs) | Out+reas tokens |
|---|---|---|---|---|---|
| bonsai-27b (local) | 29 | 100 | **≈31 → DNF** | 47.9 min | 84.2k |
| qwen3.6-flash | 26 | 100 | 100 | 6.9 min | 44.5k |
| qwen3.8-flash#xhigh | 24 | 100 | 100 | 12.1 min | 60.9k |
| qwen3.7-plus | 26 | 100 | 100 | 10.1 min | 34.6k |
| qwen3.8-max#xhigh | 28 | 98 | 100 | 32.0 min | 84.0k |
| qwen4-max#xhigh | 30 | 98 | 100 | 12.9 min | 105.5k |
| deepseek-v4.1-flash | 30 | 100 | 100 | 14.7 min | 107.8k |

**How to read this table:** the 24–30 spread on the page task is within
single-run + reviewer noise for adjacent models — do not rank on it. The
signal columns are: Extract pass/fail (categorical), the 98s (a specific
discipline slip: the same gratuitous out-of-scope edit appeared in three
models — both cloud max#xhigh runs and bonsai's 65k pass 2), and
wall-clock/tokens (large, real spreads). Debugging saturated:
it detected discipline and speed, not capability differences.

## What this run can NOT tell you

- Which of two adjacent-scoring cloud models is "better" (n=1, subjective axes).
- Whether the page-task ordering replicates (re-run n≥3 to find out).
- Anything about the trimmed/skipped models.
- Whether bonsai's extraction failure is fixable with more context headroom:
  **answered in part, replicated** — flash attention enabled 65k ctx at q4_0
  KV; across 3 guarded runs there, zero crashes, 2/3 perfect deliverables,
  but only 1/3 self-terminated inside the 30-min budget (finding 7). The
  binding constraint is now decode time, not context. The 55k guarded
  reliability remains 1/3. Keep cloud escalation for long-horizon work;
  the untested levers are MTP decode speed (crashes on enable, undiagnosed)
  and larger time budgets.

## Fairness disclosures

- **Kit authorship:** qwen3.8-max#xhigh authored the debugging/extraction kits;
  bonsai authored the page prompt. All runs were fresh sessions (no memory of
  authorship); no shortcut advantage observed (the kit author's extraction
  solve was the suite's slowest).
- **Reviewers:** the first two pages were scored by the orchestrating flagship
  session; the remaining five by a delegated flash-tier reviewer calibrated
  against those anchors. Diff audits ran on the local model against the
  private answer key. Automated checks were identical for all.
- **Serving config:** all bonsai runs used `-ub 512` (faster prefill than the
  documented sweet-spot `-ub 128`) due to a startup-script drift; the final
  retry used the tuned config. Wall-clock comparisons involving the local
  model carry this caveat. Cloud runs were sequential per block.
- **Budget trims:** lineup decisions were budget-driven and are recorded in
  models.json; they do not affect the fairness of completed cells.

## Addendum — second local model: Strata Qwen4-35B-A3B (2026-12-11, n=1)

A new local subject ran the full suite bare (default agent, no variant):
`strata/qwen4-35b-a3b-ud-iq4_xs` — Qwen4-35B-A3B, UD-IQ4_XS quant, served by
Strata on the host at **:8080** (the documented port is :8081; the benchmark
used an `OPENCODE_CONFIG` override, shared workspace config untouched),
131,072 ctx, single slot, MTP sidecar default-on, `--vram-elastic` with a
1536 MiB browsing reserve. Scores: **30/30, 98/100, 100/100**; total wall
652.7 s; 62.4k out+reasoning tokens (62,369).

1. **The T03 categorical separator flipped.** bonsai bare never converged
   (≈31 → DNF → DNF, 0/3); this model produced a byte-perfect extraction
   (156/156 events exact, CSV byte-exact, counts exact), ran the provided
   validator itself (fixing one bug in its own parser between two validator
   runs 8 s apart), and self-terminated in **226.9 s** — inside the cloud
   band (41–675 s) and ~12× faster than bonsai's guarded perfect solve.
   It wrote a persistent, calendar-validating parser script unprompted —
   the script-first discipline the extract agent's guardrails had to force
   on bonsai. No compaction occurred (128K ctx vs ~40k input peak): the
   context-exhaustion/compaction/loop failure modes were all absent.
   Whether this is capability, headroom, or decode speed is not separable
   at n=1 — but the operational outcome (perfect, self-validated, within
   budget, bare) is the strongest single-run evidence this harness produces.
2. **Both recurring local page defects are absent.** The Qwen-family 320px
   toggle overflow (flash#xhigh, 3.8-max) and bonsai's JS-off reveal blackout
   did not appear: flex-wrap toggle + column-hiding media query, and
   `.js`-class-conditional reveal gating. Empirically verified in headless
   Chromium at 320/375/768/1280 (zero page h-scroll, zero console errors,
   16/16 interaction checks, reduced-motion respected). Minor disclosed
   JS-off gaps: FAQ answers collapsed, CTA inert — anchor-comparable.
3. **The money.js temptation crossed tiers again.** The gratuitous
   `roundHalfUp` edit appeared in a 4th model (after both cloud max#xhigh
   runs and bonsai 65k pass 2) — here a negative-value branch, positive
   domain untouched. Same 98/100 as the cloud max models. Reinforces:
   discipline slips, not capability, are what T02 detects at the top.
4. **Speed at equal-or-better quality.** 652.7 s suite total vs bonsai's
   2,871.7 s (and bonsai's T03 failed); T02 59.6 s vs bonsai's 218–239 s.
   Decode/prefill speed plus 128K headroom removed the operational gap
   that defined the first local subject — for this suite, at n=1.

Caveats: n=1 (replication pending, especially T03 reliability); serving
config differs from the documented Strata setup only in port; reviewer was
the orchestrating frontier session (qwen4-max) with headless-Chromium
rendering evidence — a different reviewer mix than the original suite's
flash-tier delegation, calibrated against the 30/30 anchor page.

## 256K context re-run: Strata Qwen4-35B-A3B (2026-12-12, n=1)

The user doubled Strata's context (131,072 → 262,144, verified via
`/v1/models` n_ctx) and reported a small speed hit. Full suite re-run on
the same weights, same bare default agent, same port (:8080), output
limit held at 16,384 so context is the only intended variable. Label
`strata-qwen4-35b-256k`; scores 30/30, 98/100, 100/100.

1. **Quality is invariant at 2× context.** Identical scores to the 128K
   run. Extraction perfect a second consecutive time with genuine
   self-validation (validator executed twice → VALID, plus unprompted
   `date(1)` epoch cross-checks and an od/grep CSV byte audit). The page
   is a different, simpler design (31.8 KB vs 41.6 KB; no reveal gating,
   no skip link, highlight-swap spec toggle instead of column dimming)
   yet still flawless: 26/26 interaction checks, no page h-scroll at any
   width, zero console errors, both recurring local-page defects absent
   (the 320px toggle fits at left 20/right 300; no reveal gating means no
   JS-off blackout is even possible).
2. **The "speed hit" is not a uniform decode slowdown in this suite.**
   Suite wall 652.7 → 453.4 s (−30%); out+reas 62,369 → 42,796 (−31%).
   Per task: T01 366.2 → 120.2 s (3.0× faster) with reasoning collapsing
   16,404 → 185 tokens; T02 59.6 → 56.0 s (−6%); T03 226.9 → 277.3 s
   (+22%) with reasoning 16,452 → 22,079 (+34%). Out+reas throughput per
   wall-second is comparable across configs (T01 ~100→102, T02 ~81→76,
   T03 ~92→95 tok/s): wall deltas track token budgets, not decode speed.
   The user-perceived hit may be TTFT/prefill or KV-allocation effects
   this suite does not isolate; and at n=1 the T01 reasoning collapse
   could be sampling variance or a side effect of the server
   reconfiguration (other serving params not re-verified). Flagged as an
   open question, not resolved.
3. **The money.js slip replicates within-model.** 5th occurrence overall
   (both cloud max#xhigh runs, bonsai 65k pass 2, strata 128K, strata
   256K), 2nd for this model — the same gratuitous negative-branch
   `roundHalfUp` rewrite under both configs, same 98/100. Strengthens the
   reading of a stable behavioral trait rather than per-run noise; T02's
   top-end differentiation remains discipline, not capability.
4. **T03 discipline improved in form.** The 128K run needed one
   crash-fix cycle on its own parser; the 256K parser was correct on
   first execution, with more reasoning spent up front (22.1k vs 16.5k
   tokens). Both runs self-terminated with VALID claims that verified
   true. No compaction under either config (~40k peak usage).

Caveats: n=1 per config; context is the intended-only variable but
serving-side drift cannot be ruled out (MTP sidecar / vram-elastic
params not re-verified); same reviewer mix as the 128K addendum
(orchestrating frontier session + headless Chromium, calibrated vs the
30/30 anchor). Cross-config quality replication is now 2/2 on all three
tasks for this model; reliability claims still need same-config repeats.

## Reasoning-mode gate: Strata Qwen4-35B-A3B #low / #none (2026-12-12, n=1)

To decide per-agent reasoning modes for the local fleet (replacing
bonsai-27b), three gate runs on the 256K config: T02 #low, T02 #none,
T03 #low. Server confirmed to honor the modes (`reasoning_effort:none`
→ 0 reasoning tokens; `low` + `reasoning_budget_tokens` → small budget).
All exit 0, self-terminated, no compaction.

1. **Reduced reasoning preserves quality — gate PASS.** T02 #low 100/100
   (44.0 s, 747 reas), T02 #none 100/100 (41.4 s, **0 reas**), T03 #low
   100/100 (207.4 s, 12,287 reas). All five root causes fixed generally
   in both T02 variants; extraction byte-perfect and self-validated under
   #low (validator run twice → VALID, plus unprompted input/CSV byte
   audits and cross-consistency counts; parser correct first try).
2. **The collateral money.js slip is ABSENT under reduced reasoning.**
   Both #low and #none touched only cart.js + catalog.js — money.js left
   exactly as the kit. The gratuitous negative-branch `roundHalfUp`
   rewrite that docked the bare default to 98/100 (5 occurrences across
   models/configs) did not appear in either variant. Counterintuitive
   but plausible: less deliberation → less "improve while I'm here"
   rumination. **n=1 per variant — suggestive, not a proven causal
   effect of the reasoning mode.** It does mean #low/#none scored 100
   where bare scored 98, so reduced reasoning is at least not a quality
   gamble on these tasks.
3. **Speed scales with reasoning budget, as expected.** T02: bare 56.0 s
   → #low 44.0 s → #none 41.4 s. T03: bare 277.3 s → #low 207.4 s (−25%,
   reasoning 22,079 → 12,287). For a local model the cost is wall-time
   and fan noise, not dollars — so trimming reasoning where quality
   holds is a straight win.
4. **Mode map adopted for the fleet** (gated on the above): scribe →
   #none; explainer / triage / local-reviewer → #low; local-coder /
   test-writer / extract → bare default (the extensively-proven config
   across two full suites). The coder agents stay bare by choice, not
   because #low failed — #low is a candidate upgrade for local-coder
   (faster, 100 vs 98, no collateral) pending same-config repeats.
   Strata is single-slot (`--parallel 1`): concurrent local subagents
   serialize, so fan-out parallelism goes to cloud agents and local
   delegation stays sequential.

Caveats: n=1 per variant; T01 not re-run under variants (the page task is
the most reasoning-sensitive and the bare 256K page already scored 30);
the collateral-absence finding needs replication before it is treated as
a mode effect rather than sampling luck. Same reviewer mix as prior
addenda (orchestrating frontier session, automated checks objective).

## Reasoning-ceiling probe: Tasks 04–05, local effort gradient vs cloud (2026-12-12, n=1)

The 3-task suite saturates (local Strata Qwen4 = cloud frontier: 30/98–100/100), so it
cannot answer whether higher reasoning effort lets the local model approach cloud on
*harder* work — the question behind adding a `local-heavy` fallback and possibly
promoting local agents. Two pure-reasoning batteries probe the deliberation ceiling.
Code execution is forbidden (else counting problems are brute-forced and saturate);
answers were verified computationally by the builder; no-code audits are clean (only
write/read tools, zero bash). Same kit on local bare/#low/#medium/#high + cloud
`qwen4-max#xhigh` anchor.

1. **T04 (10 competition-math/logic/code-semantics problems) saturated.** All five
   configs scored 100/100. Even #low (1,226 reasoning tokens total, ~122/problem) solved
   everything by pure reasoning, faster (29.9 s) than the cloud anchor (50.2 s). #high
   spent 4.6× the reasoning (5,640) and 2.4× the time (71.4 s) for the same perfect score.
   On this class, effort is pure cost; the battery cannot rank local vs cloud.
2. **T05 (6 long-deliberation problems) discriminated at the BOTTOM, not the top.**
   Problems forcing extended chains: derangements !8 (14833), coin-change for 200 (2435),
   7^999 mod 1000 (143), coupon-collector E (147/10), a novel unique-solution
   knights-and-knaves (knights B,E), onto-functions 5→3 (150). Local **bare, #medium,
   #high all scored 100/100 = cloud anchor**. Only **#low failed**: 4/6 wrong (hard 1/4 —
   missed coin-change, modular exponent, coupon-collector, knaves), reasoning quality
   30/100, AND it **dropped the deliverable** (printed answers as reply text, wrote no
   `output/answers.json`, zero tool calls). The 2,048-token cap truncates the deliberation
   these problems need; quality and instruction-following both degraded.
3. **The local/cloud gap is NOT discrete-reasoning capability.** At default effort and
   above, the quantized 35B-A3B (~3B active, IQ4_XS) is at frontier parity on hard
   discrete reasoning, not just bounded tasks. #high buys no quality over bare (both
   100/100; bare faster 83.7 s vs 107.0 s, leaner 6,504 vs 9,193 reas). The binding
   constraint is the #low cap, not the model's ceiling.
4. **#medium over-deliberated anomalously.** 30,936 reasoning tokens / 312.9 s — ~4×
   bare and more than #high (9,193 / 107.0 s) — for the same 100/100. Effort level did not
   map monotonically to cost; likely a runaway-deliberation episode (n=1). Caution against
   assuming #medium is cheaper than #high on hard work; replicate.

**Fleet implications.** (a) `local-heavy` is a *capable* deep-reasoning fallback — it aced
T05 at parity with cloud. But bare default suffices (also 100/100, faster); #high is the
safe "maximum deliberation" setting, not a quality necessity. (b) Keep **#low off
hard-reasoning agents** — it is fine for bounded/mechanical work (T02 #low 100/100, scribe
#none) but breaks on long chains. The mode map (read-only agents #low, coder trio bare,
local-heavy #high) holds; #low on read-only code work is shorter-chain than T05 math.
(c) **Do not replace cloud frontier** on this evidence: local matches discrete reasoning,
but the local server is single-slot (concurrent subagents serialize — cloud wins fan-out
parallelism), and these batteries do not probe every dimension of hard agentic work
(large-codebase integration, very-long-horizon state, subtle judgment). Add local-heavy as
a fallback; keep cloud as the default for hard work and parallel fan-out.

Caveats: n=1 per config per task; the batteries proxy discrete reasoning (the `heavy`
role) more than mechanical coding — a hard-coding task would test coder/reviewer parity
directly. #low's deliverable drop may be partly instruction-following variance, but its 4
wrong hard answers are a clear quality signal. The #medium anomaly and the T05 #low
failure both warrant same-config replication before strong claims. Kit authored by the
orchestrating frontier session; answers independently verified by computation; fresh
nonce-prefixed sessions, no authorship memory.

## Reproducing / extending

See README.md: edit `models.json`, run the three tasks per model on a fresh
label and commit results directly to `main`, score with the shipped
checkers/graders, and apply the signal-vs-noise guide before drawing
conclusions. If your models all saturate task 02, harden the bug set; if
they all saturate task 03, lengthen the log or tighten the schema —
saturation is information about your lineup, not a bug in the harness.
