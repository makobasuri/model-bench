# Scorecard — Task 03 (extraction) — strata-qwen4-35b-256k

## Run metadata
| Field | Value |
|---|---|
| Task | 03-extraction |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs (bare default agent, no variant) |
| Label | strata-qwen4-35b-256k |
| Date | 2026-12-12 |
| Session ID | ses_d96f84fb0ffeiFvjLdvBaODIIJ |
| Duration | 277.3 s |
| Exit status | 0 (self-terminated) |
| Config | Strata on host :8080, 262,144 ctx (raised from 131,072), output limit 16,384 unchanged; nonce-prefixed prompt |

## Tokens
| Type | Count |
|---|---|
| Input | 26,724 |
| Output | 4,252 |
| Reasoning | 22,079 |
| Cache read | 291,038 |
| Cache write | 0 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Precision (score.mjs) | PASS | 100.0/100 — 156/156 exact, 0 partial/missing/spurious; summary.csv byte-exact; duplicates_removed=8, malformed_skipped=11 |
| Validator re-run | PASS | `node validate.mjs` in run dir → VALID, exit 0; validate.mjs byte-identical to pristine kit; input/server.log sha256 5a5b9b6f2e8a… matches kit manifest (untouched) |
| Deliverables | PASS | output/events.json (156 events, 7 fields, id==source_line ascending), output/summary.csv (header + 23 rows, LF, trailing newline); persistent parse.mjs written unprompted |

## Grade components
| Component | Weight | Earned | Evidence |
|---|---|---|---|
| A. Precision (score.mjs) | 60 | **60.0** | TOTAL PRECISION SCORE: 100.0/100 — events 70/70, CSV 20/20, counts 10/10. Full stdout: score-report.txt (local, gitignored) |
| B. Validator re-run | 15 | **15** | VALID, exit 0; validator byte-identical to kit; input untouched |
| C. Edge cases (10 × 1.5) | 15 | **15** | All 10 verified directly from output against kit log + key: ✓ midnight step-back id89 (local 2026-12-01T00:30+01:00 → 2026-11-30T23:30:00.000Z); ✓ offset pair id22/38 (same wall clock 22:14:05 at +02:00/+01:00 → 20:14:05Z / 21:14:05Z, correctly kept 1 h apart, not collapsed); ✓ ms fidelity id101 .999 / id149 .250 / id5 .000; ✓ syslog year id107 → 2026-12-01T00:05Z; ✓ timestamp-like continuations stay in stacks (no ids 82/138/154/188); ✓ all 7 `Caused by:` stacks retained; ✓ dedup keep-first (every source_line matches key); ✓ 11 malformed excluded (156 total); ✓ counts rows exact (8/11); ✓ zero-count row `events,auth,DEBUG,0` present |
| D. Self-validation discipline | 10 | **10** | Transcript: `node validate.mjs` genuinely executed twice (tail of bash commands 4 and 5), both → VALID. Beyond the required discipline: independent epoch cross-checks via `date -u -d @…` for 4 epochs, spec-example spot checks (lines 22/53/89/131/212), od/grep byte audit of the CSV (no CR, trailing newline), cross-consistency sums (=156). Parser correct on first execution this run (the 128K run needed one crash-fix cycle). Self-terminated with a complete summary whose VALID claim verified true |

**Total: 100 / 100**

## Verdict
Second consecutive perfect extraction for this model (128K and 256K), again bare-agent and self-validated — the task bonsai-27b never solved bare (0/3). 22% slower than the 128K run with 34% more reasoning tokens; quality and discipline unchanged. No compaction (peak usage far below either context limit).
