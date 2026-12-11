# Scorecard — Task 03 (log extraction) — strata-qwen4-35b

## Run metadata
| Field | Value |
|---|---|
| Task | 03-extraction |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs (bare default agent, no variant) |
| Label | strata-qwen4-35b |
| Date | 2026-12-11 |
| Session ID | ses_d98c8249bffeVDU8283efy15eF |
| Duration | 226.9 s |
| Exit status | 0 (self-terminated, well inside the 30-min cap) |
| Config | Strata on host :8080, UD-IQ4_XS, 131,072 ctx; nonce-prefixed prompt |

## Tokens
| Type | Count |
|---|---|
| Input | 39,921 |
| Output | 4,316 |
| Reasoning | 16,452 |
| Cache read | 345,649 |
| Cache write | 0 |

## Grade components
| Component | Weight | Earned | Evidence |
|---|---|---|---|
| A. Precision (score.mjs) | 60 | **60.0** | TOTAL PRECISION SCORE: 100.0/100 — 156/156 events exact (0 partial, 0 missing, 0 spurious), summary.csv byte-exact, duplicates_removed=8 and malformed_skipped=11 both exact. Full stdout: `score-report.txt` (local, gitignored) |
| B. Validator re-run | 15 | **15** | `node validate.mjs` in run dir → `VALID`, exit 0. validate.mjs byte-identical to pristine kit copy; input/ untouched |
| C. Edge cases (10 × 1.5) | 15 | **15** | All 10 verified directly from output: ✓ midnight-crossing id89 → Nov 30 23:30Z; ✓ offset pair id22/38 (same wall clock, different UTC); ✓ ms fidelity id101 .999 / id149 .250 / epoch id5 .000; ✓ syslog year id107 → 2026-12-01T00:05Z; ✓ timestamp-like continuations stay in stacks (no ids 82/138/154/188); ✓ all 7 `Caused by:` stacks retained; ✓ dedup keep-first (8 dup ids absent, 8 first-occurrence ids present); ✓ 11 malformed ids excluded; ✓ counts rows exact; ✓ zero-count row `events,auth,DEBUG,0` present |
| D. Self-validation discipline | 10 | **10** | Transcript: model ran `node parse.mjs && node validate.mjs` twice — first run crashed on a bug in its own parser (parseIso undefined-match .slice), fixed it, re-ran 8 s later → `events=156 duplicates_removed=8 malformed_skipped=11 lines=212 / VALID`, then self-terminated ("Everything checks out. Task complete.") |

**Total: 100 / 100**

## Rule violations
None. validate.mjs unedited, input/ untouched, no network/external deps. Model wrote a persistent parser (`parse.mjs`, committed) with full calendar/clock validation (daysInMonth, hour/minute/second ranges, offset bounds) — script-first working state, the discipline the extract agent's guardrails had to force on bonsai, done here unprompted.

## Verdict
**The categorical separator flipped.** bonsai-27b bare never converged on this task (≈31 → DNF → DNF, 0/3); this local Qwen4 converged to a byte-perfect result in 3.8 minutes with 20.8k out+reasoning tokens — inside the cloud band (41–675 s, 7.3–28k) and ~12× faster than bonsai's guarded perfect solve (~25 min active). No compaction needed (128K ctx vs the transcript's ~40k input peak); the failure modes that defined bonsai's T03 (context exhaustion, compaction crashes, re-diagnosis loops, time-budget DNFs) were all absent. n=1 — replication pending — but a perfect, self-validated, self-terminated bare run is the strongest single-run evidence this harness produces.
