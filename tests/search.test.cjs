"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {existsSync} = require("node:fs");
const {join} = require("node:path");
const {cities, resolveCity, places, distance, search, formatDistance} = require("../places.js");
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

test("city names and aliases support an optional matching country", () => {
  for (const [input, id] of [
    ["barcelona spain", "barcelona"], ["  LiSbOa ,  pOrTuGaL  ", "lisbon"],
    ["Lisbon", "lisbon"], ["Madrid, Spain", "madrid"], ["  MADRID  ", "madrid"]
  ]) {
    assert.equal(resolveCity(input).id, id, input);
  }
  for (const input of ["Lisbon, Spain", "Lis", "Rome", ""]) {
    assert.equal(resolveCity(input), undefined, input);
  }
});

test("Lisbon lunch includes the 5,000 m boundary and excludes 5,001 m", () => {
  const catalog = resolveCity("Lisboa").places;
  const lunch = radius => search({category: "Restaurants", radius}, catalog)
    .map(place => [place.name, distance(place)]);
  assert.deepEqual(lunch(5), [["Tile Table", 1200], ["Quay Kitchen", 5000]]);
  assert.deepEqual(lunch(6), [["Almond Window", 5001], ["Tile Table", 1200], ["Quay Kitchen", 5000]]);
});

test("Madrid lunch is ranked within its own guide and honors the rating cutoff", () => {
  const catalog = resolveCity("Madrid").places;
  const lunch = rating => search({category: "Restaurants", radius: 5, rating}, catalog)
    .map(place => [place.name, distance(place)]);
  assert.deepEqual(lunch(0), [["Saffron Counter", 850], ["Plaza Oven", 3000]]);
  assert.deepEqual(lunch(4.8), [["Saffron Counter", 850]]);
});

test("guide IDs resolve uniquely and every illustration is bundled", () => {
  assert.equal(new Set(cities.map(city => city.id)).size, cities.length);
  for (const city of cities) {
    assert.equal(new Set(city.places.map(place => place.id)).size, city.places.length);
    for (const stem of [city.hero, ...city.places.map(place => place.image)]) {
      assert.ok(existsSync(join(__dirname, "..", "assets", stem + ".jpg")), stem);
    }
  }
  for (const name of ["Lisbon", "Madrid"]) {
    const catalog = resolveCity(name).places;
    for (const [category, count] of [["Restaurants", 3], ["Attractions", 2], ["Stays", 2]]) {
      assert.equal(catalog.filter(place => place.category === category).length, count, name);
    }
  }
});
