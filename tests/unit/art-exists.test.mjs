import { test } from "node:test";
import assert from "node:assert/strict";
import { artExists } from "../../app/art-exists.ts";

test("artExists reports files under public/", () => {
  assert.equal(artExists("/next.svg"), true);
  assert.equal(artExists("/icon-missing.png"), false);
  assert.equal(artExists("/art/key-visual.png"), true);
  assert.equal(artExists("/art/no-such-image.png"), false);
});

test("artExists refuses paths that escape public/", () => {
  assert.equal(artExists("/../package.json"), false);
});
