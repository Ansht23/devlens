import { test } from "node:test";
import assert from "node:assert/strict";
import { compareLanguages } from "../lib/compare.ts";
test("Compare each project against its own total, including languages unique to one side", () => {
  assert.deepEqual(compareLanguages({ CSS: 20, HTML: 80 }, { CSS: 3, Go: 1 }), [
    { name: "HTML", left: 80, right: 0 },
    { name: "CSS", left: 20, right: 75 },
    { name: "Go", left: 0, right: 25 },
  ]);
});
test("Empty repository differs from a language with zero share", () => {
  assert.deepEqual(compareLanguages({}, { Rust: 12 }), [
    { name: "Rust", left: null, right: 100 },
  ]);
  assert.deepEqual(compareLanguages({}, {}), []);
});
