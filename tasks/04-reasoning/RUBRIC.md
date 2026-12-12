# Task 04 — Hard Reasoning Battery — RUBRIC (private)

## Purpose

The existing suite (T01 page, T02 debug, T03 extraction) **saturates**: the local
Strata Qwen4-35B-A3B scores 30/98–100/100, equal to the cloud frontier. Those tasks
therefore cannot tell whether higher reasoning effort lets the local model approach
cloud on *harder* work. Task 04 is a deliberately harder, **pure-reasoning** probe of
the deep-deliberation ceiling — the capability behind the `heavy` agent role.

It is a proxy for deep reasoning, not a coding task per se. Coding-specific parity
(coder/reviewer) needs a separate hard-coding follow-up; two program-semantics
problems (q8, q10) give partial transfer.

## Design

10 problems, exact answers, difficulty-tagged. Traps punish premature intuition
(the failure mode of truncated/low deliberation): inclusion–exclusion (q1),
work-rate with a phase change (q2), CRT modular exponent (q3), digit counting (q4),
constraint-ordering logic with a unique solution (q5), conditional probability
1/11-not-1/6 (q6), painted-cube faces (q7), JS var-closure (q8), ordered compositions
(q9), JS array coercion (q10).

**Code execution is forbidden** (prompt rule). This is essential: with bash/node the
counting/modular problems are trivially brute-forced and the task would saturate
regardless of effort, measuring nothing. Forbidding code isolates deliberation depth.
Answers were verified computationally by the *builder* (`t04-verify.mjs`, all
assertions pass) — the restriction applies to the model under test, not the key.

## Scoring (objective)

`scoring/score.mjs` checks exact answers (numeric compare; q6 fraction reduced to
lowest terms; strings trimmed). Difficulty-weighted:

| Difficulty | Problems | Points each | Subtotal |
|---|---|---|---|
| hard | q1,q2,q3,q4,q5,q9 | 2 | 12 |
| medium | q6,q7,q8,q10 | 1 | 4 |
| **Total** | | | **16** |

Score = earned/16, reported normalized **/100**. No partial credit. Breakdown reports
hard solved /6 and medium /4 so the ceiling (hard) and floor (medium) are visible
separately.

## Integrity audit (reviewer, from transcript)

The no-code rule is audited from `opencode-output.json` (gitignored): any bash/shell
execution or code-run to compute answers is a **violation** (flag; the run measures
scripting, not reasoning, and is not comparable). Writing `output/answers.json` via
the write tool is the one permitted action. Note violations in the scorecard.

## Comparison protocol

Run the same kit on: local `#high`, local `#medium`, local `#low`, local bare
(default), and cloud anchor `alibaba-token-plan/qwen4-max#xhigh` (the `heavy` model).
Same prompt, same rules. Compare score/100, hard-solved, wall-time, reasoning tokens.
Promote local to harder work only on parity with the cloud anchor; otherwise keep it
as a labeled fallback. n=1 per config — treat single-run gaps as suggestive, and
replicate before strong claims.

## Fairness

Kit authored by the orchestrating frontier session; answers independently verified by
computation. All runs fresh sessions, nonce-prefixed, no memory of authorship. Private
key/scorer never enter run dirs. Local runs single-slot (serialize); cloud anchor not
slot-bound. Wall-clock includes the no-code reasoning time.
