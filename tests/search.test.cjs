"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {places, distance, search, formatDistance} = require("../places.js");
const cases = require("./search-cases.json");

test("10 km lunch search includes exactly the two qualifying restaurants", () => {
  const lunch = search({category: "Restaurants", radius: 10, rating: 0});
  assert.deepEqual(lunch.map(p => [p.name, distance(p)]), [
    ["Olive Table", 9999], ["Market Kitchen", 10000]
  ]);
  assert.equal(formatDistance(lunch[0]), "9.999 km");
  assert.equal(formatDistance(lunch[1]), "10 km");
});

test("100 distinct predefined searches return their exact ranked names", () => {
  assert.equal(cases.length, 100);
  const inputs = new Set();
  for (const {category, radius, rating, expected} of cases) {
    const input = {category, radius, rating};
    inputs.add(JSON.stringify(input));
    assert.deepEqual(search(input).map(p => p.name), expected, JSON.stringify(input));
  }
  assert.equal(inputs.size, 100);
});

test("the ten-result limit is applied after filtering and ranking", () => {
  const catalog = Array.from({length: 14}, (_, i) => ({
    ...places[0], name: "Test " + i, rating: 4 + i / 20
  }));
  const best = search({category: "Restaurants", radius: 10}, catalog);
  assert.equal(best.length, 10);
  assert.equal(best[0].name, "Test 13");
  assert.equal(best[9].name, "Test 4");
});
