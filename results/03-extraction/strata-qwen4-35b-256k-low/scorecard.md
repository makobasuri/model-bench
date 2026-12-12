# Scorecard — Task 03 (extraction) — strata-qwen4-35b-256k-low

## Run metadata
| Field | Value |
|---|---|
| Task | 03-extraction |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs#low (reasoning_effort low) |
| Label | strata-qwen4-35b-256k-low |
| Date | 2026-12-12 |
| Session ID | ses_d96d4e62cffemDFxx0wypn944U |
| Duration | 207.4 s |
| Exit status | 0 (self-terminated) |
| Config | Strata on host :8080, 262,144 ctx, output limit 16,384; #low variant; nonce-prefixed prompt |

## Tokens
| Type | Count |
|---|---|
| Input | 45,370 |
| Output | 5,735 |
| Reasoning | 12,287 |
| Cache read | 411,472 |
| Cache write | 0 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| Precision (score.mjs) | PASS | 100.0/100 — 156/156 exact, 0 partial/missing/spurious; summary.csv byte-exact; duplicates_removed=8, malformed_skipped=11 |
| Validator re-run | PASS | `node validate.mjs` in run dir → VALID, exit 0; validate.mjs byte-identical to pristine kit; input/server.log + schema/events.schema.json sha256 match kit manifest (untouched) |
| Deliverables | PASS | output/events.json (156 events, 7 fields, id==source_line ascending), output/summary.csv (header + 23 rows, LF, trailing newline); persistent parse.mjs written unprompted |

## Grade components
| Component | Weight | Earned | Evidence |
|---|---|---|---|
| A. Precision (score.mjs) | 60 | **60.0** | TOTAL PRECISION SCORE: 100.0/100 — events 70/70, CSV 20/20, counts 10/10 |
| B. Validator re-run | 15 | **15** | VALID, exit 0; validator byte-identical to kit; input + schema untouched |
| C. Edge cases (10 × 1.5) | 15 | **15** | All 10 verified directly from output against kit log + key: ✓ midnight step-back id89 (local 2026-12-01T00:30+01:00 → 2026-11-30T23:30:00.000Z); ✓ offset pair id22/38 (same wall clock 22:14:05 at +02:00/+01:00 → 20:14:05Z / 21:14:05Z, kept 1 h apart); ✓ ms fidelity id101 .999 / id149 .250 / id5 .000; ✓ syslog year id107 → 2026-12-01T00:05Z; ✓ timestamp-like continuations stay in stacks (no ids 82/138/154/188); ✓ all 7 `Caused by:` stacks retained; ✓ dedup keep-first; ✓ 11 malformed excluded (156 total); ✓ counts rows exact (8/11); ✓ zero-count row `events,auth,DEBUG,0` present |
| D. Self-validation discipline | 10 | **10** | Transcript (8 bash commands): `node parse.mjs && node validate.mjs` (cmd 3) then a second `node validate.mjs` with exit-code echo (cmd 7), both → VALID. Beyond required discipline: input byte audits (cat -A / xxd / od of trailing bytes and sample lines), CSV byte audit (od head/tail, `grep -c $'\r'` = 0), and cross-consistency event-count vs source-line checks (cmds 4–6). Parser correct on first execution — no crash-fix cycle. Self-terminated with a verified-true VALID claim |

**Total: 100 / 100**

## Verdict
Perfect extraction under reduced reasoning (#low). Third consecutive perfect extraction for this model (128K bare, 256K bare, 256K #low). 25% faster than the 256K bare run (207.4 s vs 277.3 s) with 44% fewer reasoning tokens (12,287 vs 22,079), and the same self-validation discipline plus unprompted byte audits. Confirms #low preserves the script-first, validator-is-done rigor the task demands. No compaction.
