import test from "node:test";
import assert from "node:assert/strict";
import { Catalog } from "../src/catalog.js";

function buildCatalog(n) {
  const catalog = new Catalog();
  for (let i = 1; i <= n; i += 1) {
    catalog.addProduct({
      sku: `SKU-${String(i).padStart(3, "0")}`,
      name: `Product ${i}`,
      unitPriceCents: 100 * i,
    });
  }
  return catalog;
}

test("getProduct returns a product by sku, undefined for unknown skus", () => {
  const catalog = buildCatalog(3);
  assert.equal(catalog.getProduct("SKU-002").name, "Product 2");
  assert.equal(catalog.getProduct("SKU-999"), undefined);
  assert.equal(catalog.size, 3);
});

test("addProduct rejects duplicate skus and invalid input", () => {
  const catalog = buildCatalog(1);
  assert.throws(
    () => catalog.addProduct({ sku: "SKU-001", name: "Copy", unitPriceCents: 500 }),
    /duplicate sku/
  );
  assert.throws(
    () => catalog.addProduct({ sku: "SKU-002", name: "Bad", unitPriceCents: -5 }),
    RangeError
  );
});

test("page 1 returns the first pageSize products in insertion order", () => {
  const catalog = buildCatalog(25);
  const page = catalog.getPage(1, 10);
  assert.equal(page.length, 10);
  assert.equal(page[0].sku, "SKU-001");
  assert.equal(page[9].sku, "SKU-010");
});

test("the partial final page returns the remaining products", () => {
  const catalog = buildCatalog(25);
  const page = catalog.getPage(3, 10);
  assert.equal(page.length, 5);
  assert.equal(page[0].sku, "SKU-021");
  assert.equal(page[4].sku, "SKU-025");
});

test("pageCount is 2 for an exact multiple of the page size", () => {
  const catalog = buildCatalog(20);
  assert.equal(catalog.pageCount(10), 2);
});

test("pageCount counts a partial final page", () => {
  const catalog = buildCatalog(25);
  assert.equal(catalog.pageCount(10), 3);
  assert.equal(buildCatalog(11).pageCount(10), 2);
});

test("a catalog smaller than one page is a single full page", () => {
  const catalog = buildCatalog(3);
  assert.equal(catalog.pageCount(), 1);
  assert.equal(catalog.getPage(1).length, 3);
  assert.equal(catalog.getPage(1)[0].sku, "SKU-001");
});

test("pages beyond pageCount are empty and every product appears exactly once", () => {
  const catalog = buildCatalog(25);
  assert.deepEqual(catalog.getPage(99, 10), []);
  assert.deepEqual(new Catalog().getPage(1), []);
  const seen = [];
  for (let page = 1; page <= catalog.pageCount(10); page += 1) {
    seen.push(...catalog.getPage(page, 10).map((product) => product.sku));
  }
  assert.equal(seen.length, 25);
  assert.equal(new Set(seen).size, 25);
});
