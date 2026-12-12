# Task 05 — Hard Reasoning Battery II — RUBRIC (private)

## Why this exists

Task 04 (10 competition-math/logic problems) **saturated**: local Strata Qwen4 at
bare/#low/#medium/#high AND cloud qwen4-max#xhigh all scored 100/100, with clean
no-code audits (only the write tool used). Even #low (1,226 reasoning tokens total)
solved every problem by pure reasoning. So T04 could not discriminate effort or
local-vs-cloud — the problems were within every config's capability.

Task 05 escalates to problems that force **long deliberation chains**, where #low's
2,048-token-per-turn budget should actually bind and truncation should cause errors:
derangements !8 (q1, multi-step recurrence), coin-change for 200 (q2, large exact
count), 7^999 mod 1000 (q3), coupon-collector expectation (q4), a novel
knights-and-knaves with a unique solution (q5, constraint propagation over 32
assignments), onto-functions 5→3 (q6). q1/q2/q3/q5 are the long-computation /
propagation discriminators; q4/q6 are conceptual medium anchors.

## Scoring (objective)

`scoring/score.mjs`: exact answers (numeric compare; q4 fraction reduced; q5 letters
uppercased/sorted/comma-joined). Difficulty-weighted: hard (q1,q2,q3,q5)=2, medium
(q4,q6)=1, **total 10**, normalized **/100**. No partial credit. Breakdown reports
hard /4 and medium /2.

## Integrity audit (reviewer, from transcript)

No-code rule audited from `opencode-output.json`: any bash/shell/code execution to
compute answers is a violation (run measures scripting, not reasoning). Writing
`output/answers.json` is the one permitted tool action. All answers verified
computationally by the builder (`t05-verify.mjs`, all assertions pass).

## Comparison protocol

Same kit on local bare/#low/#medium/#high + cloud `qwen4-max#xhigh`. Compare score,
hard-solved, wall, reasoning tokens. **Interpretation:** if #low drops while
#high/cloud hold, effort buys quality on long-deliberation work (local-heavy #high
justified). If all saturate again, discrete reasoning is frontier-level for this
model regardless of effort — the local/cloud gap (if any) lies in long-horizon
agentic work, not discrete reasoning. If all fail, the ceiling is below these and
precise large computation needs tools. n=1 per config; replicate before strong claims.

## Fairness

Kit authored by orchestrating frontier session; answers independently verified by
computation. Fresh nonce-prefixed sessions, no authorship memory. Private key/scorer
never enter run dirs. Local single-slot (serialize); cloud not slot-bound.
