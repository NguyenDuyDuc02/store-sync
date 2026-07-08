import test from "node:test";
import assert from "node:assert/strict";
import { parseWorksheetRows, normalizeProductRows } from "./importProducts.js";

test("parseWorksheetRows uses the first row as headers", () => {
  const worksheet = {
    data: [
      ["title", "description", "price", "sku"],
      ["Demo product", "A nice product", "19.99", "SKU-001"],
    ],
  };

  const rows = parseWorksheetRows(worksheet);

  assert.deepEqual(rows, [
    {
      title: "Demo product",
      description: "A nice product",
      price: "19.99",
      sku: "SKU-001",
    },
  ]);
});

test("normalizeProductRows maps common columns into a Shopify-friendly payload", () => {
  const rows = [
    {
      title: "Sample product",
      description: "Great product",
      vendor: "Acme",
      productType: "Accessories",
      tags: "sale, new",
      handle: "sample-product",
      price: "15.50",
      sku: "SKU-001",
      barcode: "123456789",
    },
  ];

  const normalized = normalizeProductRows(rows);

  assert.equal(normalized[0].title, "Sample product");
  assert.equal(normalized[0].bodyHtml, "Great product");
  assert.equal(normalized[0].vendor, "Acme");
  assert.equal(normalized[0].productType, "Accessories");
  assert.equal(normalized[0].tags, "sale, new");
  assert.equal(normalized[0].handle, "sample-product");
  assert.deepEqual(normalized[0].variants[0], {
    price: "15.50",
    sku: "SKU-001",
    barcode: "123456789",
  });
});
