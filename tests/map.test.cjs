"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {statSync} = require("node:fs");
const {join} = require("node:path");
const {buildMap} = require("../tools/build-map.cjs");
const {cities, walkingMinutes, metresForMinutes} = require("../places.js");

/* Independent conversion from metres east/north of the origin to latitude/longitude (spherical earth). */
const RADIUS = 6371008.8;
const LAT0 = 49.48361;
const LON0 = 8.47556;
const toDeg = radians => radians * 180 / Math.PI;
const at = (east, north) => ({
  lat: LAT0 + toDeg(north / RADIUS),
  lon: LON0 + toDeg(east / (RADIUS * Math.cos(LAT0 * Math.PI / 180)))
});
const way = (tags, ...points) => ({type: "way", tags, geometry: points.map(([east, north]) => at(east, north))});
const options = {lat: LAT0, lon: LON0, extent: 5200};

test("AC-06 the build projects to metres from the origin and sorts ways into layers", () => {
  const map = buildMap({elements: [
    way({highway: "residential"}, [0, 0], [0, 100], [0, 200]),
    way({highway: "tertiary"}, [-500, -500], [500, -500]),
    way({highway: "primary"}, [0, 0], [1000, 0]),
    way({highway: "motorway_link"}, [0, 10], [0, 1010]),
    way({railway: "rail"}, [0, -1000], [2000, -1000]),
    way({natural: "water"}, [100, 100], [300, 100], [300, 300], [100, 300], [100, 100]),
    way({leisure: "park"}, [-300, -300], [-100, -300], [-100, -100], [-300, -100], [-300, -300])
  ]}, options);
  assert.equal(map.layers.minor, "M0 0l0 200");
  assert.equal(map.layers.main, "M-500 -500l1000 0");
  assert.equal(map.layers.major, "M0 0l1000 0M0 10l0 1000");
  assert.equal(map.layers.rail, "M0 -1000l2000 0");
  assert.equal(map.layers.water, "M100 100l200 0l0 200l-200 0z");
  assert.equal(map.layers.parks, "M-300 -300l200 0l0 200l-200 0z");
  assert.equal(map.extent, 5200);
  assert.deepEqual(map.origin, {lat: LAT0, lon: LON0});
  assert.match(map.attribution, /OpenStreetMap contributors/);
  assert.match(map.attribution, /ODbL/);
});

test("AC-06 rivers keep a width in metres by name and kind", () => {
  const map = buildMap({elements: [
    way({waterway: "river", name: "Rhein"}, [-2000, -100], [2000, -100]),
    way({waterway: "river", name: "Neckar"}, [0, 0], [0, 1000]),
    way({waterway: "river"}, [0, 2000], [0, 3000]),
    way({waterway: "canal"}, [500, 0], [500, 800])
  ]}, options);
  assert.deepEqual(map.rivers, [
    {width: 300, d: "M-2000 -100l4000 0"},
    {width: 110, d: "M0 0l0 1000"},
    {width: 80, d: "M0 2000l0 1000"},
    {width: 25, d: "M500 0l0 800"}
  ]);
});

test("AC-06 the build drops ways outside the extent and trims points that leave it", () => {
  const map = buildMap({elements: [
    way({highway: "residential"}, [60000, 0], [61000, 0]),
    way({highway: "residential"}, [0, 500], [1000, 500], [8000, 3500], [9000, 3500])
  ]}, options);
  assert.equal(map.layers.minor, "M0 500l1000 0l7000 3000");
});

test("AC-06 the build simplifies nearly straight lines to 2 m and removes duplicate points", () => {
  const map = buildMap({elements: [
    way({highway: "residential"}, [0, 0], [500, 1], [1000, 0], [1000, 0], [1500, 600])
  ]}, options);
  assert.equal(map.layers.minor, "M0 0l1000 0l500 600");
});

test("AC-06 the built Mannheim map has all layers, stays small and covers every place", () => {
  const {mannheim} = require("../maps/mannheim.js");
  for (const layer of ["water", "parks", "rail", "minor", "main", "major"]) {
    assert.ok(typeof mannheim.layers[layer] === "string" && mannheim.layers[layer].startsWith("M"), layer);
  }
  assert.ok(mannheim.rivers.length >= 2);
  assert.ok(mannheim.rivers.every(river => river.width > 0 && river.d.startsWith("M")));
  assert.deepEqual(mannheim.origin, {lat: 49.48361, lon: 8.47556});
  assert.equal(mannheim.extent, 5200);
  assert.match(mannheim.attribution, /© OpenStreetMap contributors/);
  assert.ok(statSync(join(__dirname, "..", "maps", "mannheim.js")).size < 1500000, "map file size");
  const city = cities.find(candidate => candidate.id === "mannheim");
  for (const place of city.places) {
    assert.ok(Math.abs(place.east) <= mannheim.extent && Math.abs(place.north) <= mannheim.extent, place.name);
  }
});

test("AC-06 only the Mannheim guide has a map and the ring scale matches the walking time", () => {
  assert.equal(cities.find(city => city.id === "mannheim").map, "mannheim");
  for (const id of ["barcelona", "lisbon", "madrid"]) {
    assert.equal(cities.find(city => city.id === id).map, undefined, id);
  }
  assert.ok(Math.abs(metresForMinutes(15) - 961.5384615) < 1e-6);
  for (const minutes of [1, 15, 60, 90]) {
    assert.equal(walkingMinutes({east: metresForMinutes(minutes), north: 0}), minutes, minutes + " min");
  }
});
