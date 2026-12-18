import assert from "node:assert/strict";
import { test } from "node:test";

import {
  type Asset,
  parsePrice,
  summarize,
  valueChange,
  warrantyLabel,
  worthOf,
} from "./assets.ts";

const asset = (fields: Partial<Asset>): Asset => ({
  id: "1",
  name: "Laptop",
  category: "electronics",
  status: "owned",
  purchased_on: null,
  purchase_price: null,
  current_value: null,
  warranty_until: null,
  location: null,
  notes: null,
  ...fields,
});

test("an asset is worth its current value, else its price", () => {
  assert.equal(worthOf(asset({ purchase_price: 10, current_value: 7 })), 7);
  assert.equal(worthOf(asset({ purchase_price: 10 })), 10);
  assert.equal(worthOf(asset({ current_value: 0, purchase_price: 10 })), 0);
  assert.equal(worthOf(asset({})), null);
});

test("sums only the assets still owned", () => {
  const assets = [
    asset({ purchase_price: 18_000_000, current_value: 13_000_000 }),
    asset({ purchase_price: 2_500_000_000.5 }),
    asset({ status: "sold", purchase_price: 6_500_000, current_value: 1 }),
    asset({ status: "gone", purchase_price: 900_000 }),
  ];
  assert.deepEqual(summarize(assets), {
    count: 2,
    value: 2_513_000_000.5,
    cost: 2_518_000_000.5,
    gain: -5_000_000,
    unvalued: 0,
  });
});

test("counts owned assets without any value, and their price only if set", () => {
  const assets = [asset({}), asset({ current_value: 5 }), asset({})];
  assert.deepEqual(summarize(assets), {
    count: 3,
    value: 5,
    cost: 0,
    gain: 0,
    unvalued: 2,
  });
});

test("an empty list sums to zero", () => {
  assert.deepEqual(summarize([]), {
    count: 0,
    value: 0,
    cost: 0,
    gain: 0,
    unvalued: 0,
  });
});

test("says when a warranty runs out", () => {
  const today = "2026-12-18";
  assert.equal(warrantyLabel("2026-12-18", today), "Habis hari ini");
  assert.equal(warrantyLabel("2027-01-17", today), "Habis dalam 30 hari");
  assert.equal(warrantyLabel("2027-01-18", today), "18 Jan 2027");
  assert.equal(warrantyLabel("2026-12-17", today), "Sudah habis");
  assert.equal(warrantyLabel(null, today), null);
});

test("reads a price typed as a plain number", () => {
  assert.equal(parsePrice(""), null);
  assert.equal(parsePrice("18000000"), 18_000_000);
  assert.equal(parsePrice("0"), 0);
  assert.equal(parsePrice("2500000000.5"), 2_500_000_000.5);
  for (const wrong of [
    "-1",
    "18.000.000",
    "12,5",
    "Rp 5",
    "abc",
    "1e12",
    "Infinity",
  ])
    assert.equal(parsePrice(wrong), undefined, wrong);
});

test("says how far the value moved from the price", () => {
  const moved = (purchase_price: number | null, current_value: number | null) =>
    valueChange(asset({ purchase_price, current_value }));
  assert.equal(moved(18_000_000, 13_000_000), "turun 27,8%");
  assert.equal(moved(11_000_000, 13_500_000), "naik 22,7%");
  assert.equal(moved(1_000_000, 1_000_100), "sama dengan harga beli");
  assert.equal(moved(null, 13_000_000), null);
  assert.equal(moved(18_000_000, null), null);
  assert.equal(moved(0, 5_000_000), null);
});

test("compares value with price only for assets that have a price", () => {
  const assets = [
    asset({ current_value: 2_000_000_000 }),
    asset({ purchase_price: 18_000_000, current_value: 13_000_000 }),
    asset({ purchase_price: 5_000_000 }),
    asset({ status: "sold", purchase_price: 1, current_value: 100 }),
  ];
  assert.equal(summarize(assets).gain, -5_000_000);
});
