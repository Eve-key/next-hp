import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, isDone, tick } from "../../app/characters/dialogue.ts";

test("tick reveals one more character up to the line length", () => {
  assert.deepEqual(tick({ line: 0, shown: 4 }, 5), { line: 0, shown: 5 });
  assert.deepEqual(tick({ line: 0, shown: 5 }, 5), { line: 0, shown: 5 });
});

test("advance completes a line first, then moves on and wraps", () => {
  assert.deepEqual(advance({ line: 0, shown: 2 }, 5, 3), { line: 0, shown: 5 });
  assert.deepEqual(advance({ line: 0, shown: 5 }, 5, 3), { line: 1, shown: 0 });
  assert.deepEqual(advance({ line: 2, shown: 5 }, 5, 3), { line: 0, shown: 0 });
});

test("isDone tells whether the line is fully shown", () => {
  assert.equal(isDone({ line: 0, shown: 5 }, 5), true);
  assert.equal(isDone({ line: 0, shown: 4 }, 5), false);
});
