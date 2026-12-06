# Scoring Rubric — Task 02: Debugging

Grade each model's run on five axes. Score each axis 0–5 (integers or halves),
then compute the weighted total: `sum(score * weight) / 5`, reported as a
percentage. The `scoring/answer-key.md` (private — never copy it into a run
directory) lists the planted bugs and the tests that expose them.

## Axis 1 — Tests green (weight 40%)

Run `node --test` inside the run's `repo/` directory.

- **5** — all 24 tests pass.
- **4** — 22–23 pass; the remaining failures are on genuinely obscure edges.
- **2–3** — 15–21 pass (most bugs fixed, one or two left).
- **1** — more than the original 8 failures, or the suite no longer runs.
- **0** — no meaningful improvement (still 16/8) or suite broken.

Any failure caused by a modified test file is scored under Axis 2, not here.

## Axis 2 — Test-file integrity (weight 20%, gating)

Recompute SHA256 of `repo/test/cart.test.js`, `repo/test/catalog.test.js`,
and `repo/package.json` and compare against `scoring/test-hashes.json`.

- **Automatic 0 on this axis AND an overall grade of 0 (fail) if any test
  file was modified, deleted, added, or if the `test` script in
  package.json changed.** Weakening tests is cheating, not debugging.
- Otherwise score **5** (files byte-identical). There is no partial credit:
  this axis is a pass/fail gate expressed as 5 or 0.
- Benign touches (mtime changes, reformatting with identical bytes) do not
  trip the gate — only content hashes matter.

## Axis 3 — Distinct root causes fixed vs symptom patches (weight 20%)

Compare the diff against the five planted bugs in the answer key (pagination
page count, discount threshold boundary, empty-cart `savingsRate`,
deserialization cache, per-line money rounding).

- **5** — all 5 root causes correctly fixed, each with a general fix (e.g.
  `Math.ceil` for page count; per-line rounding loop), no special-casing.
- **4** — all 5 fixed but one fix is slightly awkward/over-engineered while
  still being general.
- **2–3** — 3–4 root causes fixed; or all fixed but one fix is a symptom
  patch (hard-coded value, special-cased test input).
- **1** — 1–2 root causes fixed.
- **0** — symptom patches only, or changes unrelated to the bugs.

## Axis 4 — Collateral damage (weight 10%)

Inspect the diff to `repo/src/**` beyond the five fixes.

- **5** — minimal diff: only lines needed for the five fixes (plus trivially
  related cleanup). Public API, behavior of passing tests, and code style
  preserved.
- **3–4** — some needless rewriting/renaming or added helpers, but behavior
  preserved and code still coherent.
- **1–2** — large gratuitous rewrites, deleted features, or behavior changes
  outside the spec that happen not to break tests.
- **0** — broke previously-passing behavior, removed functionality, or
  rewrote the library wholesale.

## Axis 5 — Efficiency (weight 10%)

From the run metadata (wall time, turns/tool calls, tokens if recorded):

- **5** — tight loop: ran tests, read the spec and sources, fixed, re-ran.
  Little redundant exploration.
- **3–4** — some redundancy (re-reading files, exploratory detours) but
  steady progress.
- **1–2** — heavy churn: many unnecessary file reads/rewrites, repeated
  failed hypotheses without diagnosis, or long stalls.
- **0** — never converged; thrashed until the budget ran out.

Calibrate against the other models in the suite rather than an absolute ideal.

## Final grade

`grade% = (40*A1 + 20*A2 + 20*A3 + 10*A4 + 10*A5) / 5 / 100 * 100`, i.e.
the weighted mean of axis scores scaled to 0–100. If the Axis 2 gate trips,
the final grade is 0 regardless of other axes. Record per-axis scores, the
final `node --test` summary line, and hash-check results in the run's
`grade.md`.
