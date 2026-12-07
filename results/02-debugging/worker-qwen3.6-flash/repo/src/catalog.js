import { assertIntegerCents } from "./money.js";

export const DEFAULT_PAGE_SIZE = 10;

export class Catalog {
  #products = [];
  #bySku = new Map();

  addProduct({ sku, name, unitPriceCents }) {
    if (typeof sku !== "string" || sku.length === 0) {
      throw new TypeError("sku must be a non-empty string");
    }
    if (typeof name !== "string" || name.length === 0) {
      throw new TypeError("name must be a non-empty string");
    }
    assertIntegerCents(unitPriceCents, "unitPriceCents");
    if (this.#bySku.has(sku)) {
      throw new Error(`duplicate sku: ${sku}`);
    }
    const product = Object.freeze({ sku, name, unitPriceCents });
    this.#products.push(product);
    this.#bySku.set(sku, product);
    return product;
  }

  getProduct(sku) {
    return this.#bySku.get(sku);
  }

  get size() {
    return this.#products.length;
  }

  pageCount(pageSize = DEFAULT_PAGE_SIZE) {
    if (!Number.isInteger(pageSize) || pageSize < 1) {
      throw new RangeError("pageSize must be a positive integer");
    }
    const total = Math.ceil(this.#products.length / pageSize);
    return total === 0 ? 0 : total;
  }

  searchProducts(term) {
    const needle = String(term).toLowerCase();
    return this.#products.filter((product) =>
      product.name.toLowerCase().includes(needle)
    );
  }

  getPage(page, pageSize = DEFAULT_PAGE_SIZE) {
    if (!Number.isInteger(page) || page < 1) {
      throw new RangeError("page numbers are 1-based positive integers");
    }
    if (page > this.pageCount(pageSize)) {
      return [];
    }
    const start = (page - 1) * pageSize;
    return this.#products.slice(start, start + pageSize);
  }

  [Symbol.iterator]() {
    return this.#products[Symbol.iterator]();
  }
}
