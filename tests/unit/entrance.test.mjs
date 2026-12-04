import { test } from "node:test";
import assert from "node:assert/strict";
import { ENTRANCE_KEY, hasSeenEntrance, markEntranceSeen } from "../../app/entrance/entrance-state.ts";

test("seen flag is read from storage", () => {
  assert.equal(hasSeenEntrance({ getItem: (key) => (key === ENTRANCE_KEY ? "1" : null) }), true);
  assert.equal(hasSeenEntrance({ getItem: () => null }), false);
});

test("blocked or missing storage counts as not seen and never throws", () => {
  assert.equal(hasSeenEntrance({ getItem: () => { throw new Error("blocked"); } }), false);
  assert.equal(hasSeenEntrance(null), false);
  assert.doesNotThrow(() => markEntranceSeen({ setItem: () => { throw new Error("quota"); } }));
  assert.doesNotThrow(() => markEntranceSeen(null));
});

test("marking stores the flag", () => {
  const saved = new Map();
  markEntranceSeen({ setItem: (key, value) => saved.set(key, value) });
  assert.equal(saved.get(ENTRANCE_KEY), "1");
});
