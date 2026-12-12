"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {existsSync} = require("node:fs");
const {join} = require("node:path");
const {cities, resolveCity, places, distance, search, formatDistance, walkingMinutes, formatWalk, radarScale, radarPoint} = require("../places.js");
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
    for (const stem of [city.hero, ...city.places.map(place => place.image)].filter(Boolean)) {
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

test("AC-03 walking time is distance x 1.3 at 5 km/h rounded to whole minutes", () => {
  const minutes = name => walkingMinutes(places.find(place => place.name === name));
  assert.equal(minutes("Gothic Passage"), 13);
  assert.equal(minutes("Casa Lino"), 19);
  assert.equal(minutes("Patio Azul"), 94);
  assert.equal(minutes("Olive Table"), 156);
  assert.equal(minutes("Market Kitchen"), 156);
  assert.equal(minutes("Hilltop Grill"), 281);
  for (const [metres, expected] of [[3794, 59], [3846, 60], [3910, 61]]) {
    assert.equal(walkingMinutes({east: metres, north: 0}), expected, metres + " m");
  }
});

test("AC-03 walking time reads in minutes below an hour and in hours from 60 minutes", () => {
  assert.equal(formatWalk(1), "1 min");
  assert.equal(formatWalk(13), "13 min");
  assert.equal(formatWalk(59), "59 min");
  assert.equal(formatWalk(60), "1 h");
  assert.equal(formatWalk(61), "1 h 1 min");
  assert.equal(formatWalk(94), "1 h 34 min");
  assert.equal(formatWalk(156), "2 h 36 min");
  assert.equal(formatWalk(120), "2 h");
});

test("AC-03 every place in every guide has a walking time of at least one minute", () => {
  for (const city of cities) {
    for (const place of city.places) {
      const minutes = walkingMinutes(place);
      assert.ok(Number.isInteger(minutes) && minutes >= 1, city.name + " " + place.name);
    }
  }
});

test("AC-03 the walking time does not change which places a radius search returns", () => {
  const names = search({category: "Restaurants", radius: 10, rating: 0}).map(place => place.name);
  assert.deepEqual(names, ["Olive Table", "Market Kitchen"]);
});

test("AC-04 the Mannheim guide resolves and has twelve places at walking scale", () => {
  assert.equal(resolveCity("Mannheim").id, "mannheim");
  assert.equal(resolveCity("  mannheim , germany ").id, "mannheim");
  const catalog = resolveCity("Mannheim").places;
  assert.equal(catalog.length, 12);
  for (const [category, count] of [["Restaurants", 5], ["Attractions", 4], ["Stays", 3]]) {
    assert.equal(catalog.filter(place => place.category === category).length, count, category);
  }
  assert.equal(resolveCity("Mannheim").origin, "Water Tower");
});

test("AC-04 a walking-time budget lists places at or below the budget and includes the boundary", () => {
  const catalog = resolveCity("Mannheim").places;
  const names = options => search({category: "All places", radius: 10, rating: 0, ...options}, catalog).map(place => place.name);
  assert.deepEqual(names({minutes: 15}), ["Neckar Table", "Quadrat Kitchen", "Planken Counter", "Fountain Walk"]);
  assert.deepEqual(names({minutes: 16}), ["Neckar Table", "Quadrat Kitchen", "Ring Kitchen", "Planken Counter", "Fountain Walk"]);
  assert.deepEqual(names({minutes: 10}), ["Quadrat Kitchen", "Fountain Walk"]);
  assert.deepEqual(names({minutes: 3}), ["Fountain Walk"]);
  assert.deepEqual(names({minutes: 2}), []);
});

test("AC-04 the budget combines with category, rating and radius", () => {
  const catalog = resolveCity("Mannheim").places;
  const names = options => search({category: "All places", radius: 10, rating: 0, ...options}, catalog).map(place => place.name);
  assert.deepEqual(names({category: "Restaurants", minutes: 15}), ["Neckar Table", "Quadrat Kitchen", "Planken Counter"]);
  assert.deepEqual(names({category: "Restaurants", minutes: 15, rating: 4.7}), ["Neckar Table", "Quadrat Kitchen"]);
  assert.deepEqual(names({category: "Stays", minutes: 20}), ["Hotel Quadrat"]);
  assert.deepEqual(names({category: "Stays", minutes: 19}), []);
  assert.deepEqual(names({radius: 1, minutes: 15}), ["Neckar Table", "Quadrat Kitchen", "Planken Counter", "Fountain Walk"]);
  assert.deepEqual(names({radius: 1}), ["Neckar Table", "Quadrat Kitchen", "Ring Kitchen", "Planken Counter", "Fountain Walk"]);
});

test("AC-04 without a budget the results are the same as before and Barcelona is unchanged", () => {
  const catalog = resolveCity("Mannheim").places;
  const restaurants = options => search({category: "Restaurants", radius: 10, rating: 0, ...options}, catalog).map(place => place.name);
  assert.deepEqual(restaurants({}), ["Harbour Grill", "Neckar Table", "Quadrat Kitchen", "Ring Kitchen", "Planken Counter"]);
  assert.deepEqual(restaurants({minutes: undefined}), restaurants({}));
  assert.deepEqual(search({category: "Restaurants", radius: 10, rating: 0}).map(place => place.name), ["Olive Table", "Market Kitchen"]);
  assert.deepEqual(search({category: "Restaurants", radius: 10, rating: 0, minutes: 45}), []);
  assert.deepEqual(search({category: "All places", radius: 10, rating: 0, minutes: 30}).map(place => place.name),
    ["Casa Lino", "Gothic Passage", "Fountain Gardens"]);
});

test("AC-05 the radar scale uses at most four rings and covers the largest walking time", () => {
  assert.deepEqual(radarScale(15), {step: 5, outer: 15, rings: [5, 10, 15]});
  assert.deepEqual(radarScale(16), {step: 5, outer: 20, rings: [5, 10, 15, 20]});
  assert.deepEqual(radarScale(20), {step: 5, outer: 20, rings: [5, 10, 15, 20]});
  assert.deepEqual(radarScale(21), {step: 10, outer: 30, rings: [10, 20, 30]});
  assert.deepEqual(radarScale(62), {step: 30, outer: 90, rings: [30, 60, 90]});
  assert.deepEqual(radarScale(156), {step: 60, outer: 180, rings: [60, 120, 180]});
  assert.deepEqual(radarScale(281), {step: 120, outer: 360, rings: [120, 240, 360]});
  assert.deepEqual(radarScale(1), {step: 1, outer: 1, rings: [1]});
  assert.deepEqual(radarScale(0), radarScale(1));
  for (let max = 1; max <= 600; max++) {
    const scale = radarScale(max);
    assert.ok(scale.rings.length >= 1 && scale.rings.length <= 4, "rings for " + max);
    assert.ok(scale.outer >= max, "outer for " + max);
  }
});

test("AC-05 a marker lies in the direction of its place at a radius that matches its walking time", () => {
  const close = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-9, label + " " + actual);
  const neckar = resolveCity("Mannheim").places.find(place => place.name === "Neckar Table");
  const onRing = radarPoint(neckar, 15);
  close(onRing.x, 0.6, "x");
  close(onRing.y, -0.8, "y");
  const north = radarPoint({east: 0, north: 500}, 16);
  close(north.x, 0, "north x");
  close(north.y, -0.5, "north y");
  const east = radarPoint({east: 1000, north: 0}, 32);
  close(east.x, 0.5, "east x");
  close(east.y, 0, "east y");
  const west = radarPoint({east: -1000, north: 0}, 32);
  close(west.x, -0.5, "west x");
  assert.deepEqual(radarPoint({east: 0, north: 0}, 10), {x: 0, y: 0});
});

test("AC-05 every place of every guide fits inside the outer ring of its own scale", () => {
  for (const city of cities) {
    const scale = radarScale(Math.max(...city.places.map(walkingMinutes)));
    for (const place of city.places) {
      const {x, y} = radarPoint(place, scale.outer);
      assert.ok(Math.hypot(x, y) <= 1 + 1e-9, city.name + " " + place.name);
    }
  }
});
