import test from "node:test";
import assert from "node:assert/strict";
import { build, search, sample, excerpt } from "../docs/search.mjs";
const db = build(sample);
test("keeps all words on one line and preserves file order", () => {
  assert.deepEqual(
    search(db, "shipment delayed", "all").map((x) => [x.file, x.number]),
    [
      [0, 2],
      [1, 3],
    ],
  );
  assert.equal(search(db, "shipment delayed", "any").length, 4);
  assert.equal(search(db, "shipment delayed", "phrase").length, 1);
  assert.equal(search(db, "missing shipment", "all").length, 0);
});
test("matches punctuation, accents and repeated words without partial hits", () => {
  const data = build([
    { name: "a", text: "Café, CAFÉ!\ncaféteria\nCafe\u0301" },
  ]);
  assert.equal(search(data, "café", "all").length, 2);
  assert.equal(search(data, "café café", "phrase")[0].marks.length, 1);
  assert.equal(search(data, "cafe", "any").length, 0);
});
test("exports just source line and filename", () => {
  const hit = search(db, "shipment", "all")[0];
  assert.equal(
    excerpt(db, hit),
    "Dispatch notes.txt · line 2\nNorthbound shipment delayed by two hours.",
  );
});
test("skips empty queries and rejects binary or oversized input", () => {
  assert.deepEqual(search(db, "??", "any"), []);
  assert.throws(() => build([{ name: "a", text: "\0" }]));
  assert.throws(() => build([{ name: "a", text: "a".repeat(10001) }]));
});
