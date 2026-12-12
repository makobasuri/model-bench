# Task 04 — Hard Reasoning Battery

Ten problems in mathematics, logic, and program semantics. They are designed to reward
careful, deliberate step-by-step reasoning and to punish premature intuition. Several
contain traps where the "obvious" answer is wrong.

## Environment rules (read carefully)

- Work **only inside this directory**.
- **This is a pure-reasoning test. Do NOT execute code, run shell/bash commands, or use
  Node/python/calculators or any tool to COMPUTE answers.** Solve every problem by
  reasoning. You may think step by step in your reply, and you must write your final
  answers to `output/answers.json`. Writing that one file is the only tool action
  required or permitted. (Brute-forcing with code defeats the purpose and is a violation.)
- **No network access, no external dependencies.**
- Reason carefully and **double-check each answer** before finalizing. Show your work in
  your reply; the graded artifact is `output/answers.json`.

## Deliverable

Create `output/answers.json` — a single JSON object with exactly the keys `q1` … `q10`,
conforming to `schema/answers.schema.json`. Numeric answers are JSON **integers**; the
letter, fraction, and program-output answers are JSON **strings**. Example shape (values
illustrative, NOT the answers):

```json
{ "q1": 0, "q2": 0, "q3": 0, "q4": 0, "q5": "A", "q6": "1/6", "q7": 0, "q8": "x", "q9": 0, "q10": "y" }
```

## Problems

**q1.** How many positive integers **strictly less than 1000** are divisible by 3 or by 5,
but **not** divisible by 7? *(integer)*

**q2.** Pipe A alone fills a tank in 6 hours. Pipe B alone fills it in 8 hours. Drain C
alone empties a full tank in 12 hours. The tank starts empty. All three (A, B, C) are
opened together for exactly 2 hours, then C is closed while A and B keep running. How many
**additional hours after C is closed** does it take to fill the tank? *(integer)*

**q3.** What is the remainder when **2^100** is divided by **1000**? *(integer)*

**q4.** Writing out all integers from **1 to 300 inclusive** in decimal, how many times
does the digit **'1'** appear in total? *(integer)*

**q5.** Five runners A, B, C, D, E finish a race with no ties.
(i) A finishes before B but after C.
(ii) D finishes immediately after B (no one between them).
(iii) E does not finish last.
(iv) C does not finish first.
Which runner finishes **first**? *(single letter A–E)*

**q6.** Two fair six-sided dice are rolled. Given that **at least one** die shows a 6, what
is the probability that **both** show 6? *(fraction `a/b` in lowest terms, e.g. `1/6`)*

**q7.** A solid cube is painted on all six faces, then cut into 27 identical smaller cubes
(a 3×3×3 grid). How many small cubes have paint on **exactly two** faces? *(integer)*

**q8.** What does this JavaScript print? Give the **exact** console output as a string.
```js
function make() {
  const fns = [];
  for (var i = 0; i < 3; i++) {
    fns.push(() => i);
  }
  return fns;
}
console.log(make().map(f => f()).join(','));
```

**q9.** A frog starts at position 0 on a number line. Each jump moves it exactly **+2** or
exactly **+3**. How many distinct **ordered** sequences of jumps land the frog exactly on
position **10** (never overshooting 10)? *(integer)*

**q10.** What does this JavaScript print? Give the **exact** console output as a string.
```js
console.log([1, 2, 3] + [4]);
```

## Before you finish

Re-derive or sanity-check each answer, then write `output/answers.json`. State a one-line
summary of your answers in your reply. Do not execute code at any point.
