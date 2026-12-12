import test from "node:test";
import assert from "node:assert/strict";
import Cart, { MAX_QUANTITY_PER_LINE, DISCOUNT_THRESHOLD_CENTS } from "../src/cart.js";

function product(sku, unitPriceCents, name = sku) {
  return Object.freeze({ sku, name, unitPriceCents });
}

test("addItem tracks lines, quantities, and subtotal", () => {
  const cart = new Cart();
  cart.addItem(product("A", 1250), 2);
  cart.addItem(product("B", 400), 3);
  assert.equal(cart.itemCount, 5);
  assert.equal(cart.subtotal(), 2500 + 1200);
  const lines = cart.lines;
  assert.equal(lines.length, 2);
  assert.deepEqual(lines[0], {
    sku: "A",
    name: "A",
    unitPriceCents: 1250,
    quantity: 2,
    lineTotal: 2500,
  });
});

test("addItem merges duplicate skus up to the quantity limit", () => {
  const cart = new Cart();
  cart.addItem(product("A", 500), 40);
  cart.addItem(product("A", 500), 59);
  assert.equal(cart.quantityOf("A"), MAX_QUANTITY_PER_LINE);
  assert.throws(() => cart.addItem(product("A", 500), 1), RangeError);
});

test("addItem and updateQuantity reject invalid quantities", () => {
  const cart = new Cart();
  assert.throws(() => cart.addItem(product("A", 500), 0), RangeError);
  assert.throws(() => cart.addItem(product("A", 500), 100), RangeError);
  assert.throws(() => cart.addItem(product("A", 500), 1.5), RangeError);
  cart.addItem(product("A", 500), 1);
  assert.throws(() => cart.updateQuantity("A", -1), RangeError);
  assert.throws(() => cart.updateQuantity("A", 100), RangeError);
});

test("updateQuantity sets quantities, zero removes, unknown skus return false", () => {
  const cart = new Cart();
  cart.addItem(product("A", 500), 2);
  assert.equal(cart.updateQuantity("A", 7), true);
  assert.equal(cart.quantityOf("A"), 7);
  assert.equal(cart.updateQuantity("NOPE", 3), false);
  assert.equal(cart.removeItem("NOPE"), false);
  assert.equal(cart.updateQuantity("A", 0), true);
  assert.equal(cart.hasItem("A"), false);
  assert.equal(cart.removeItem("A"), false);
});

test("setDiscountPercent validates the percent range", () => {
  const cart = new Cart();
  cart.setDiscountPercent(15);
  assert.equal(cart.discountPercent, 15);
  assert.throws(() => cart.setDiscountPercent(-1), RangeError);
  assert.throws(() => cart.setDiscountPercent(51), RangeError);
  assert.throws(() => cart.setDiscountPercent(10.5), RangeError);
});

test("a discount applies above the eligibility threshold", () => {
  const cart = new Cart();
  cart.addItem(product("A", 1200), 10);
  cart.setDiscountPercent(10);
  assert.equal(cart.subtotal(), 12_000);
  assert.equal(cart.discountAmount(), 1200);
  assert.equal(cart.total(), 10_800);
});

test("no discount applies below the eligibility threshold", () => {
  const cart = new Cart();
  cart.addItem(product("A", 9999), 1);
  cart.setDiscountPercent(20);
  assert.equal(cart.subtotal(), 9999);
  assert.equal(cart.discountAmount(), 0);
  assert.equal(cart.total(), 9999);
});

test("a subtotal of exactly the threshold is eligible for the discount", () => {
  const cart = new Cart();
  cart.addItem(product("A", 2500), 4);
  cart.setDiscountPercent(10);
  assert.equal(cart.subtotal(), DISCOUNT_THRESHOLD_CENTS);
  assert.equal(cart.discountAmount(), 1000);
  assert.equal(cart.total(), 9000);
});

test("discounts round half-up per line, not on the grand total", () => {
  const cart = new Cart();
  cart.addItem(product("A", 301), 10);
  cart.addItem(product("B", 701), 10);
  cart.setDiscountPercent(15);
  assert.equal(cart.subtotal(), 10_020);
  assert.equal(cart.discountAmount(), 452 + 1052);
  assert.equal(cart.total(), 10_020 - 1504);
});

test("a single line rounds its discount half-up", () => {
  const cart = new Cart();
  cart.addItem(product("A", 1001), 10);
  cart.setDiscountPercent(15);
  assert.equal(cart.discountAmount(), 1502);
  assert.equal(cart.total(), 8508);
});

test("an empty cart has zero subtotal, discount, and total", () => {
  const cart = new Cart();
  assert.equal(cart.itemCount, 0);
  assert.deepEqual(cart.lines, []);
  assert.equal(cart.subtotal(), 0);
  assert.equal(cart.discountAmount(), 0);
  assert.equal(cart.total(), 0);
});

test("checkout of an empty cart returns a zeroed receipt with savingsRate 0", () => {
  const receipt = new Cart().checkout();
  assert.deepEqual(receipt, {
    itemCount: 0,
    subtotal: 0,
    discount: 0,
    total: 0,
    savingsRate: 0,
  });
  assert.equal(Number.isNaN(receipt.savingsRate), false);
});

test("checkout reports the receipt and does not mutate the cart", () => {
  const cart = new Cart();
  cart.addItem(product("A", 2000), 10);
  cart.setDiscountPercent(10);
  const receipt = cart.checkout();
  assert.deepEqual(receipt, {
    itemCount: 10,
    subtotal: 20_000,
    discount: 2000,
    total: 18_000,
    savingsRate: 0.1,
  });
  assert.equal(cart.subtotal(), 20_000);
  assert.equal(cart.quantityOf("A"), 10);
  assert.equal(cart.discountPercent, 10);
});

test("serialize/deserialize round-trips cart contents", () => {
  const cart = new Cart();
  cart.addItem(product("A", 1250), 2);
  cart.addItem(product("B", 400), 3);
  cart.setDiscountPercent(5);
  const restored = Cart.deserialize(cart.serialize());
  assert.equal(restored.subtotal(), cart.subtotal());
  assert.equal(restored.quantityOf("A"), 2);
  assert.equal(restored.quantityOf("B"), 3);
  assert.equal(restored.discountPercent, 5);
  assert.deepEqual(restored.lines, cart.lines);
  assert.throws(() => Cart.deserialize(JSON.stringify({ version: 1, items: [] })), Error);
});

test("deserializing the same payload twice yields independent carts", () => {
  const cart = new Cart();
  cart.addItem(product("A", 800), 2);
  const payload = cart.serialize();
  const first = Cart.deserialize(payload);
  const second = Cart.deserialize(payload);
  assert.notEqual(first, second);
  first.updateQuantity("A", 9);
  first.setDiscountPercent(20);
  assert.equal(second.quantityOf("A"), 2);
  assert.equal(second.discountPercent, 0);
  assert.equal(second.subtotal(), 1600);
});

test("mutating a deserialized cart never affects the source cart", () => {
  const source = new Cart();
  source.addItem(product("A", 800), 2);
  source.setDiscountPercent(10);
  const restored = Cart.deserialize(source.serialize());
  restored.addItem(product("B", 350), 4);
  restored.updateQuantity("A", 1);
  restored.setDiscountPercent(0);
  assert.equal(source.subtotal(), 1600);
  assert.equal(source.quantityOf("A"), 2);
  assert.equal(source.hasItem("B"), false);
  assert.equal(source.discountPercent, 10);
});
