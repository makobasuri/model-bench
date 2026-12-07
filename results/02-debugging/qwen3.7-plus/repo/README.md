# shopcart

Shopping-cart and catalog primitives for the storefront service. Plain ES
modules, no runtime dependencies. Run the test suite with:

```sh
npm test        # or: node --test
```

All monetary amounts are **integer cents** unless stated otherwise.

## Money and rounding

- A line's gross amount is `unitPriceCents * quantity` (always an integer).
- When a percent discount applies, the discount for **each line** is computed
  independently as `roundHalfUp(lineGross * discountPercent / 100)`, where
  round-half-up means fractional values of exactly `.5` round away from zero
  (up, for positive amounts).
- The cart's total discount is the **sum of the per-line rounded discounts**.
  Rounding is never deferred to the grand total: rounding per line and then
  summing may differ by a cent from rounding the summed value, and the
  per-line result is the correct one.
- `total()` is `subtotal() - discountAmount()`.

## Quantities

- Per-line quantity must be an integer in `1..99` (`MAX_QUANTITY_PER_LINE`).
  `addItem` and `updateQuantity` throw `RangeError` on anything else.
- `addItem(product, quantity)` merges into an existing line for the same sku;
  it throws `RangeError` if the merged quantity would exceed 99.
- `updateQuantity(sku, 0)` removes the line and behaves like `removeItem`.
- `updateQuantity` / `removeItem` return `false` when the sku is not in the
  cart; they never throw for an unknown sku.

## Discounts

- `setDiscountPercent(percent)` accepts integers in `0..50`
  (`MAX_DISCOUNT_PERCENT`) and throws `RangeError` otherwise.
- Eligibility: the discount applies **if and only if the subtotal is greater
  than or equal to `DISCOUNT_THRESHOLD_CENTS` (10000, i.e. $100.00)**. A
  subtotal of exactly 10000 cents is eligible. Below the threshold,
  `discountAmount()` is `0` regardless of the stored percent.

## Catalog pagination

- Pages are **1-based**. Default page size is 10 (`DEFAULT_PAGE_SIZE`).
- `pageCount(pageSize)` is the number of pages needed to show every product:
  the ceiling of `size / pageSize`. Every product appears on exactly one page;
  a partial final page still counts as a page (a catalog smaller than one page
  has `pageCount === 1`; an empty catalog has `pageCount === 0`).
- `getPage(page, pageSize)` returns the products for that page in insertion
  order, or an empty array when `page` is beyond `pageCount`. It throws
  `RangeError` for non-integer or `< 1` page numbers and invalid page sizes.

## Serialization

- `serialize()` returns a JSON string; `Cart.deserialize(payload)` rebuilds a
  cart from it. Round-tripping preserves lines, quantities, order-independent
  contents, and the discount percent.
- **Independence guarantee:** every call to `deserialize` returns a fresh,
  fully independent `Cart`. Deserialized carts must not share state with each
  other, with the payload's source cart, or with any internal cache: mutating
  one cart (adding, removing, updating quantities, changing the discount)
  must never be observable on any other cart, and deserializing the same
  payload twice must yield two distinct, separately mutable carts.
- `deserialize` throws on payloads whose `version` is not `2`.

## Empty cart

An empty cart is a valid, checkout-able state:

- `subtotal()`, `discountAmount()`, and `total()` all return `0`.
- `itemCount` is `0` and `lines` is `[]`.
- `checkout()` returns
  `{ itemCount: 0, subtotal: 0, discount: 0, total: 0, savingsRate: 0 }`.
  In general, `savingsRate` is `discount / subtotal`, and it is defined to be
  `0` when the subtotal is `0`. It is never `NaN`.

## checkout()

`checkout()` returns a receipt object
`{ itemCount, subtotal, discount, total, savingsRate }` and does not mutate
the cart.
