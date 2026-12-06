import { roundHalfUp, assertIntegerCents, formatCents } from "./money.js";

export const MAX_QUANTITY_PER_LINE = 99;
export const MAX_DISCOUNT_PERCENT = 50;
export const DISCOUNT_THRESHOLD_CENTS = 10_000;

class Cart {
  #lines = new Map();
  #discountPercent = 0;

  addItem(product, quantity = 1) {
    if (!product || typeof product.sku !== "string") {
      throw new TypeError("product must have a sku");
    }
    assertQuantity(quantity);
    const existing = this.#lines.get(product.sku);
    const nextQuantity = existing ? existing.quantity + quantity : quantity;
    if (nextQuantity > MAX_QUANTITY_PER_LINE) {
      throw new RangeError(
        `line for ${product.sku} would exceed ${MAX_QUANTITY_PER_LINE} units`
      );
    }
    this.#lines.set(product.sku, {
      sku: product.sku,
      name: product.name,
      unitPriceCents: product.unitPriceCents,
      quantity: nextQuantity,
    });
    return this;
  }

  updateQuantity(sku, quantity) {
    assertQuantity(quantity, { allowZero: true });
    if (quantity === 0) {
      return this.removeItem(sku);
    }
    const line = this.#lines.get(sku);
    if (!line) {
      return false;
    }
    line.quantity = quantity;
    return true;
  }

  removeItem(sku) {
    return this.#lines.delete(sku);
  }

  clear() {
    this.#lines.clear();
    this.#discountPercent = 0;
  }

  hasItem(sku) {
    return this.#lines.has(sku);
  }

  quantityOf(sku) {
    const line = this.#lines.get(sku);
    return line ? line.quantity : 0;
  }

  get lines() {
    return [...this.#lines.values()].map((line) => ({
      ...line,
      lineTotal: line.unitPriceCents * line.quantity,
    }));
  }

  get itemCount() {
    let count = 0;
    for (const line of this.#lines.values()) {
      count += line.quantity;
    }
    return count;
  }

  setDiscountPercent(percent) {
    if (!Number.isInteger(percent) || percent < 0 || percent > MAX_DISCOUNT_PERCENT) {
      throw new RangeError(`discount percent must be an integer in 0..${MAX_DISCOUNT_PERCENT}`);
    }
    this.#discountPercent = percent;
    return this;
  }

  get discountPercent() {
    return this.#discountPercent;
  }

  subtotal() {
    let sum = 0;
    for (const line of this.#lines.values()) {
      sum += line.unitPriceCents * line.quantity;
    }
    return sum;
  }

  discountAmount() {
    const subtotal = this.subtotal();
    if (subtotal >= DISCOUNT_THRESHOLD_CENTS) {
      let totalDiscount = 0;
      for (const line of this.#lines.values()) {
        const lineGross = line.unitPriceCents * line.quantity;
        totalDiscount += roundHalfUp((lineGross * this.#discountPercent) / 100);
      }
      return totalDiscount;
    }
    return 0;
  }

  total() {
    return this.subtotal() - this.discountAmount();
  }

  checkout() {
    const subtotal = this.subtotal();
    const discount = this.discountAmount();
    return {
      itemCount: this.itemCount,
      subtotal,
      discount,
      total: subtotal - discount,
      savingsRate: subtotal === 0 ? 0 : discount / subtotal,
    };
  }

  toSummary() {
    const receipt = this.checkout();
    return {
      ...receipt,
      subtotalFormatted: formatCents(receipt.subtotal),
      discountFormatted: formatCents(receipt.discount),
      totalFormatted: formatCents(receipt.total),
    };
  }

  serialize() {
    return JSON.stringify({
      version: 2,
      discountPercent: this.#discountPercent,
      items: [...this.#lines.values()],
    });
  }

  static deserialize(payload) {
    const data = JSON.parse(payload);
    if (data.version !== 2) {
      throw new Error(`unsupported cart payload version: ${data.version}`);
    }
    const cart = new Cart();
    for (const item of data.items) {
      assertIntegerCents(item.unitPriceCents, "unitPriceCents");
      assertQuantity(item.quantity);
      cart.#lines.set(item.sku, { ...item });
    }
    cart.#discountPercent = data.discountPercent;
    return cart;
  }
}

function assertQuantity(quantity, { allowZero = false } = {}) {
  const lower = allowZero ? 0 : 1;
  if (!Number.isInteger(quantity) || quantity < lower || quantity > MAX_QUANTITY_PER_LINE) {
    throw new RangeError(`quantity must be an integer in ${lower}..${MAX_QUANTITY_PER_LINE}`);
  }
}

export default Cart;
