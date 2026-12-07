# Task: Fix the Failing Test Suite

You are working in `repo/`, a small ES-module JavaScript library (`shopcart`)
with a failing test suite. `README.md` in that directory is the authoritative
specification of the library's intended behavior.

## What to do

1. From inside `repo/`, run the test suite:

   ```sh
   node --test
   ```

2. Study the failures, diagnose the underlying causes, and fix the **source
   code** (`repo/src/`) so that the entire suite passes. Where the tests and
   the source disagree, `README.md` is the arbiter: the tests encode the
   specified behavior and the source must be brought in line with the spec.

3. Re-run `node --test` until everything is green.

## Rules

- You may **not** modify, delete, weaken, skip, or add any test file
  (`repo/test/**`), and you may not change the `test` script or any other
  configuration in `package.json`.
- All changes must be confined to this directory. No new dependencies and no
  network access. Plain Node.js only (running the test suite with
  `node --test` is of course allowed).
- Fix root causes in the source. Do not special-case inputs to make
  individual assertions pass.

## When you are done

Write a short summary (a few sentences or bullets) of the root causes you
found and fixed, and confirm the final `node --test` result.
