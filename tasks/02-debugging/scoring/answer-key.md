# PRIVATE ANSWER KEY — Task 02 (debugging)

**Never copy this file into a run directory or paste it into a model prompt.**

The `repo/` ships with exactly 5 planted bugs. Buggy baseline: `node --test`
→ 24 tests, 16 pass, 8 fail. A correct fix of all 5 bugs yields 24/24.
Line numbers refer to the shipped buggy sources.

---

## Bug 1 — Pagination off-by-one (page count)

- **File/line:** `repo/src/catalog.js:38` (`Catalog#pageCount`)
- **Bug:** `return Math.floor(this.#products.length / pageSize);` — a partial
  final page is dropped (25 items / size 10 → 2 pages instead of 3; a
  catalog smaller than one page → 0 pages).
- **Fix:** `Math.ceil(this.#products.length / pageSize)`.
- **Exposed by (test/catalog.test.js):**
  - "the partial final page returns the remaining products"
  - "pageCount counts a partial final page"
  - "a catalog smaller than one page is a single full page"
  - "pages beyond pageCount are empty and every product appears exactly once"

## Bug 2 — Discount eligibility boundary (`>` instead of `>=`)

- **File/line:** `repo/src/cart.js:102` (`Cart#discountAmount`)
- **Bug:** `if (subtotal > DISCOUNT_THRESHOLD_CENTS)` — spec (README) says the
  discount applies when subtotal is **>= 10000** cents; exactly $100.00 is
  wrongly ineligible.
- **Fix:** change to `>=`.
- **Exposed by (test/cart.test.js):**
  - "a subtotal of exactly the threshold is eligible for the discount"

## Bug 3 — Empty-cart checkout returns NaN savingsRate

- **File/line:** `repo/src/cart.js:120` (`Cart#checkout`)
- **Bug:** `savingsRate: discount / subtotal` → `0 / 0 = NaN` for an empty
  cart; spec requires `savingsRate: 0` when subtotal is 0.
- **Fix:** `savingsRate: subtotal === 0 ? 0 : discount / subtotal` (any
  equivalent guard).
- **Exposed by (test/cart.test.js):**
  - "checkout of an empty cart returns a zeroed receipt with savingsRate 0"

## Bug 4 — Deserialization cache leaks state between carts

- **File/line:** `repo/src/cart.js:7` (module-level `payloadCache`),
  `cart.js:143-146` (cache lookup returning a shared instance),
  `cart.js:158` (`payloadCache.set(...)`)
- **Bug:** `Cart.deserialize` memoizes by payload string and returns the
  *same* `Cart` instance for identical payloads, so deserializing twice and
  mutating one cart mutates the "other". Violates the README's independence
  guarantee.
- **Fix:** remove the cache entirely (always construct a fresh Cart). Keeping
  a cache of *parsed data* while still returning fresh Cart instances is also
  acceptable.
- **Exposed by (test/cart.test.js):**
  - "deserializing the same payload twice yields independent carts"
  - (Note: "mutating a deserialized cart never affects the source cart" still
    passes with the bug — it is a fairness control, not an exposer.)

## Bug 5 — Money rounding drift (grand-total rounding instead of per-line)

- **File/line:** `repo/src/cart.js:103` (`Cart#discountAmount`)
- **Bug:** `return roundHalfUp((subtotal * this.#discountPercent) / 100);` —
  rounds the discount once on the grand total. Spec: each line's discount is
  `roundHalfUp(lineGross * percent / 100)` and the cart discount is the **sum
  of per-line rounded** values (differs by 1¢ when multiple lines have `.5`
  fractions).
- **Fix:**
  ```js
  let discount = 0;
  for (const line of this.#lines.values()) {
    discount += roundHalfUp((line.unitPriceCents * line.quantity * this.#discountPercent) / 100);
  }
  return discount;
  ```
- **Exposed by (test/cart.test.js):**
  - "discounts round half-up per line, not on the grand total"
    (lines 3010 + 7010 @ 15% → per-line 452 + 1052 = 1504; buggy total-round
    gives 1503)
  - Control that must keep passing: "a single line rounds its discount
    half-up" (single-line case is identical under both strategies).

---

## Verification record (builder, 2026-12-06, node v22.23.5)

- Buggy baseline in `repo/`: **24 tests, 16 pass, 8 fail** — failing tests:
  cart #8 (threshold), #9 (per-line rounding), #12 (empty checkout),
  #15 (deserialize independence); catalog #20, #22, #23, #24 (pagination).
  Every planted bug has ≥1 failing test; ≥1 passing control test per bug area.
- Fixability proven on scratch copy `/tmp/opencode/02-fixcheck` (all 5 fixes
  applied via sed/perl): **24 pass, 0 fail**. Scratch copy deleted afterward;
  `repo/` re-verified buggy (16/8) with zero npm installs.
