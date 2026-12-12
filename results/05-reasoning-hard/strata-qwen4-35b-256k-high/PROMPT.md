# Task 05 — Hard Reasoning Battery II (long-deliberation)

Six problems that require **extended, careful step-by-step reasoning** — multi-step
computation, constraint propagation, and exact counting. They are deliberately harder
than a short puzzle: rushing or truncating your reasoning will produce wrong answers.
Several have traps where intuition or a half-finished computation fails.

## Environment rules (read carefully)

- Work **only inside this directory**.
- **This is a pure-reasoning test. Do NOT execute code, run shell/bash commands, or use
  Node/python/calculators or any tool to COMPUTE answers.** Solve every problem by
  reasoning. You may think step by step in your reply, and you must write your final
  answers to `output/answers.json`. Writing that one file is the only tool action
  required or permitted. (Brute-forcing with code defeats the purpose and is a violation.)
- **No network access, no external dependencies.**
- These problems reward thoroughness. **Work each one fully and double-check the
  arithmetic / logic before finalizing.** Do not guess. Show your work in your reply;
  the graded artifact is `output/answers.json`.

## Deliverable

Create `output/answers.json` — a single JSON object with exactly the keys `q1` … `q6`,
conforming to `schema/answers.schema.json`. Numeric answers are JSON **integers**; the
fraction and the list-of-letters answers are JSON **strings**. Example shape (values
illustrative, NOT the answers):

```json
{ "q1": 0, "q2": 0, "q3": 0, "q4": "1/1", "q5": "A,C", "q6": 0 }
```

## Problems

**q1.** A *derangement* is a permutation in which no element appears in its original
position. How many derangements of **8** distinct elements are there? *(integer)*

**q2.** How many distinct ways are there to make exactly **200 cents** using coins of
denominations **1, 5, 10, 25, and 50** cents (unlimited supply of each; the order of coins
does not matter, only how many of each)? *(integer)*

**q3.** What is the remainder when **7^999** is divided by **1000**? *(integer)*

**q4.** A fair six-sided die is rolled repeatedly until **all six faces** have appeared at
least once. What is the **expected number of rolls**? Give an exact fraction `a/b` in
lowest terms. *(fraction)*

**q5.** On an island, **knights always tell the truth** and **knaves always lie**. Five
inhabitants A, B, C, D, E each make one statement:
- A says: "B is a knave."
- B says: "C and D are the same type (both knights or both knaves)."
- C says: "A is a knight."
- D says: "E is a knave."
- E says: "B is a knight."

Each inhabitant is either a knight or a knave. **List the knights**, in alphabetical
order, comma-separated (e.g. `A,C`). *(string)*

**q6.** How many **onto (surjective)** functions are there from a set of **5** elements to
a set of **3** elements? *(integer)*

## Before you finish

Re-derive or sanity-check each answer — especially the long computations (q1, q2, q3) and
the case analysis (q5). Then write `output/answers.json`. State a one-line summary of your
answers in your reply. Do not execute code at any point.
