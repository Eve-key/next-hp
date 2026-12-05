import { test } from "node:test";
import assert from "node:assert/strict";
import { heroines, findHeroine, heroineNeighbors, standImage, outfitLabels } from "../../app/content/heroines.ts";
import { places, nightLabel } from "../../app/content/places.ts";
import { artwork, scenes } from "../../app/content/site.ts";

test("four heroines in the fixed order with kanji/katakana names", () => {
  assert.deepEqual(heroines.map((h) => h.id), ["shizuku", "orika", "noa", "mia"]);
  assert.equal(findHeroine("mia").name, "鷲宮 ミア");
  assert.equal(findHeroine("mia").grade, "高校三年");
  for (const h of heroines) {
    assert.match(h.name, /^[\p{Script=Han}\p{Script=Katakana}ー]+ [\p{Script=Han}\p{Script=Katakana}ー]+$/u);
    assert.equal(h.lines.length, 3);
    assert.equal(findHeroine(h.id), h);
  }
  assert.equal(findHeroine("__proto__"), undefined);
});

test("neighbors wrap at both ends", () => {
  assert.equal(heroineNeighbors("shizuku").previous.id, "mia");
  assert.equal(heroineNeighbors("mia").next.id, "shizuku");
  assert.equal(heroineNeighbors("missing"), undefined);
});

test("image paths follow the prompt sheet", () => {
  assert.equal(standImage("noa", "uniform"), "/art/chara/noa-uniform.png");
  assert.equal(standImage("orika", "casual"), "/art/chara/orika-casual.png");
  assert.deepEqual(outfitLabels, { uniform: "制服", casual: "私服" });
  assert.deepEqual(places.map((p) => p.image), [
    "/art/place/1-torii.png", "/art/place/2-hotaru.png", "/art/place/3-sando.png", "/art/place/4-tsukimi.png",
    "/art/place/5-tsuribashi.png", "/art/place/6-hokora.png", "/art/place/7-hoshimikan.png",
  ]);
  assert.equal(artwork.length, 15);
  assert.deepEqual(scenes.map((s) => s.image), ["/art/cg/cg-01.png", "/art/cg/cg-02.png", "/art/cg/cg-03.png"]);
});

test("places are seven nights with valid heroine references", () => {
  assert.deepEqual(places.map((p) => p.night), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(places.map((p) => p.who), ["orika", "mia", "orika", "noa", "all", "shizuku", "all"]);
  assert.equal(nightLabel(1), "一夜目");
  assert.equal(nightLabel(7), "七夜目");
});
