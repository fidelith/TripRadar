"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {cities, shortlistLimit, addSaved, removeSaved, restoreSaved, parseSaved} = require("../places.js");

test("AC-11 the shortlist keeps at most seven places in the order they were saved", () => {
  assert.equal(shortlistLimit, 7);
  let list = [];
  for (const id of ["a", "b", "c", "d", "e", "f", "g"]) {
    const result = addSaved(list, id);
    assert.equal(result.added, true);
    assert.equal(result.full, false);
    list = result.list;
  }
  assert.deepEqual(list, ["a", "b", "c", "d", "e", "f", "g"]);
  const eighth = addSaved(list, "h");
  assert.equal(eighth.added, false);
  assert.equal(eighth.full, true);
  assert.deepEqual(eighth.list, list);
});

test("AC-11 saving a place twice does not add it again", () => {
  const first = addSaved(["a"], "a");
  assert.equal(first.added, false);
  assert.equal(first.full, false);
  assert.deepEqual(first.list, ["a"]);
  const full = addSaved(["a", "b", "c", "d", "e", "f", "g"], "a");
  assert.equal(full.full, false);
});

test("AC-11 removing a place keeps the order and a restored place returns to its old position", () => {
  const list = ["a", "b", "c", "d"];
  assert.deepEqual(removeSaved(list, "b"), ["a", "c", "d"]);
  assert.deepEqual(removeSaved(list, "x"), list);
  assert.deepEqual(restoreSaved(["a", "c", "d"], "b", 1), list);
  assert.deepEqual(restoreSaved(["a", "c", "d"], "z", 0), ["z", "a", "c", "d"]);
  assert.deepEqual(restoreSaved(["a"], "b", 9), ["a", "b"]);
  assert.deepEqual(restoreSaved(["a", "b"], "a", 0), ["a", "b"]);
  assert.deepEqual(restoreSaved(["a", "b", "c", "d", "e", "f", "g"], "h", 0), ["a", "b", "c", "d", "e", "f", "g"]);
});

test("AC-11 stored data is read safely and damaged data is ignored", () => {
  const empty = Object.fromEntries(cities.map(city => [city.id, []]));
  assert.deepEqual(parseSaved(null, cities), empty);
  assert.deepEqual(parseSaved("", cities), empty);
  assert.deepEqual(parseSaved("{not json", cities), empty);
  assert.deepEqual(parseSaved("[1,2,3]", cities), empty);
  assert.deepEqual(parseSaved("\"text\"", cities), empty);
  const good = parseSaved(JSON.stringify({mannheim: ["neckar-table", "quadrat-kitchen"], barcelona: ["olive"]}), cities);
  assert.deepEqual(good.mannheim, ["neckar-table", "quadrat-kitchen"]);
  assert.deepEqual(good.barcelona, ["olive"]);
  assert.deepEqual(good.lisbon, []);
  const damaged = parseSaved(JSON.stringify({
    mannheim: ["neckar-table", "neckar-table", "unknown", 7, null, "quadrat-kitchen"],
    paris: ["x"], lisbon: "tile-table", madrid: {}
  }), cities);
  assert.deepEqual(damaged.mannheim, ["neckar-table", "quadrat-kitchen"]);
  assert.deepEqual(damaged.lisbon, []);
  assert.deepEqual(damaged.madrid, []);
  assert.equal(damaged.paris, undefined);
});

test("AC-11 stored data never holds more than seven places per guide", () => {
  const ids = cities.find(city => city.id === "mannheim").places.map(place => place.id);
  assert.ok(ids.length > 7);
  const stored = parseSaved(JSON.stringify({mannheim: ids}), cities);
  assert.deepEqual(stored.mannheim, ids.slice(0, 7));
});
