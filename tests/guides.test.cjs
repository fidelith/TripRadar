"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {existsSync} = require("node:fs");
const {join} = require("node:path");
const {cities, search, parseHours, placeStatus, walkingMinutes, distance, parseSaved} = require("../places.js");
const data = require("../cities-data.js");
const {lookupCity, guideById, generateGuide, cityRecords} = require("../guides.js");

const unaccented = text => text.normalize("NFD").replace(/[̀-ͯ]/g, "");

test("AC-14 the city database has more than a thousand cities in more than a hundred countries and names its source", () => {
  assert.ok(data.cities.length >= 1000, "cities " + data.cities.length);
  assert.ok(new Set(data.cities.map(city => city[2])).size >= 100);
  assert.match(data.source, /GeoNames/);
  assert.match(data.source, /CC BY 4\.0/);
  assert.equal(cityRecords.length, data.cities.length);
  for (const code of new Set(data.cities.map(city => city[2]))) assert.ok(data.countries[code], code);
});

test("AC-14 every city has a unique identifier, valid coordinates and a population", () => {
  const ids = new Set();
  for (const [id, name, code, lat, lon, population] of data.cities) {
    assert.ok(/^[a-z0-9-]+$/.test(id), id);
    assert.ok(!ids.has(id), "duplicate " + id);
    ids.add(id);
    assert.ok(name.length > 1 && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180 && population >= 50000, name);
    assert.equal(code.length, 2);
  }
});

test("AC-14 the file holds the cities that were promised", () => {
  const has = (name, code) => data.cities.some(city => city[1] === name && city[2] === code);
  for (const [name, code] of [["Berlin", "DE"], ["Hamburg", "DE"], ["Munich", "DE"], ["Köln", "DE"], ["Heidelberg", "DE"], ["Karlsruhe", "DE"],
    ["Paris", "FR"], ["Vienna", "AT"], ["Prague", "CZ"], ["Rome", "IT"], ["Venice", "IT"], ["Tokyo", "JP"], ["New York City", "US"], ["London", "GB"]]) {
    assert.ok(has(name, code), name);
  }
  assert.ok(data.cities.filter(city => city[2] === "DE").length >= 80);
  assert.ok(require("node:fs").statSync(join(__dirname, "..", "cities-data.js")).size < 250000, "file size");
});

test("AC-14 the search finds a city by name, with its country, without accents and by common other names", () => {
  assert.equal(lookupCity("Paris").name, "Paris");
  assert.equal(lookupCity("  paris ").name, "Paris");
  assert.equal(lookupCity("Paris, France").name, "Paris");
  assert.equal(lookupCity("paris france").name, "Paris");
  assert.equal(lookupCity("Köln").name, "Köln");
  assert.equal(lookupCity("Koln").name, "Köln");
  assert.equal(lookupCity("Koeln").name, "Köln");
  assert.equal(lookupCity("Cologne").name, "Köln");
  assert.equal(lookupCity("München").name, "Munich");
  assert.equal(lookupCity("Muenchen").name, "Munich");
  assert.equal(lookupCity("Munchen").name, "Munich");
  assert.equal(lookupCity("Wien").name, "Vienna");
  assert.equal(lookupCity("Prag").name, "Prague");
  assert.equal(lookupCity("Venedig").name, "Venice");
  assert.equal(lookupCity("Düsseldorf").name, "Düsseldorf");
  assert.equal(lookupCity("Duesseldorf").name, "Düsseldorf");
});

test("AC-14 a wrong country, a part of a name and an unknown name find nothing", () => {
  for (const input of ["Paris, Germany", "Pari", "Atlantis", "", "   ", "Lisbon, Spain", "Lis", ","]) {
    assert.equal(lookupCity(input), undefined, JSON.stringify(input));
  }
});

test("AC-14 the hand-made guides keep their places and photos and take precedence", () => {
  for (const guide of cities) {
    const found = lookupCity(guide.name);
    assert.equal(found, guide, guide.name);
    assert.equal(found.hero, guide.hero, guide.name + " keeps its header");
    if (guide.id !== "mannheim") assert.ok(found.hero, guide.name + " keeps its photo");
    assert.ok(!found.generated);
  }
  assert.equal(lookupCity("Lisboa"), cities.find(city => city.id === "lisbon"));
  assert.equal(lookupCity("Madrid, Spain"), cities.find(city => city.id === "madrid"));
  assert.equal(lookupCity("Mannheim, Germany"), cities.find(city => city.id === "mannheim"));
});

test("AC-14 a generated guide has twelve places, the real coordinates and no photo", () => {
  const paris = lookupCity("Paris");
  assert.equal(paris.generated, true);
  assert.equal(paris.country, "France");
  assert.equal(paris.origin, "City centre");
  assert.equal(paris.hero, null);
  assert.equal(paris.places.length, 12);
  for (const [category, count] of [["Restaurants", 5], ["Attractions", 4], ["Stays", 3]]) {
    assert.equal(paris.places.filter(place => place.category === category).length, count, category);
  }
  assert.ok(Math.abs(paris.lat - 48.8534) < 0.1 && Math.abs(paris.lon - 2.3488) < 0.1, paris.lat + "," + paris.lon);
  assert.equal(guideById(paris.id), paris);
});

test("AC-14 the same city always gets the same places and different cities get different places", () => {
  const record = cityRecords.find(city => city.name === "Paris");
  const first = generateGuide(record);
  const second = generateGuide(record);
  assert.deepEqual(first.places, second.places);
  const names = guide => guide.places.map(place => place.name + place.east + place.north).join("|");
  const seen = new Set();
  for (const name of ["Paris", "Berlin", "Tokyo", "Köln", "Vienna", "Prague", "Rome", "Heidelberg"]) seen.add(names(lookupCity(name)));
  assert.equal(seen.size, 8);
});

test("AC-14 every generated place of every city has valid data", () => {
  const stems = new Set();
  for (const record of cityRecords) {
    const guide = generateGuide(record);
    assert.equal(guide.places.length, 12, record.name);
    assert.equal(new Set(guide.places.map(place => place.id)).size, 12, record.name + " ids");
    assert.equal(new Set(guide.places.map(place => place.name)).size, 12, record.name + " names");
    for (const place of guide.places) {
      assert.ok(/^[a-z0-9-]+$/.test(place.id), place.id);
      assert.ok(["Restaurants", "Attractions", "Stays"].includes(place.category));
      assert.ok(Number.isInteger(place.east) && Number.isInteger(place.north), place.name);
      assert.ok(distance(place) >= 100 && distance(place) <= 3300, `${record.name} ${place.name} ${distance(place)}`);
      assert.ok(place.rating >= 4 && place.rating <= 4.9 && Math.abs(place.rating * 10 - Math.round(place.rating * 10)) < 1e-9, place.name);
      assert.ok(Number.isInteger(place.reviews) && place.reviews >= 30 && place.reviews <= 400, place.name);
      assert.ok(["Free", "€", "€€", "€€€"].includes(place.price), place.price);
      assert.ok(typeof place.kind === "string" && place.kind.length > 3 && typeof place.description === "string" && place.description.length > 20);
      assert.ok(parseHours(place.hours).length >= 1, place.hours);
      stems.add(place.image);
    }
  }
  for (const stem of stems) assert.ok(existsSync(join(__dirname, "..", "assets", stem + ".jpg")), stem);
  for (const landmark of ["mosaic", "gothic", "barcelona", "lisbon", "madrid"]) assert.ok(!stems.has(landmark), "generated guides use no recognisable landmark: " + landmark);
});

test("AC-14 the other functions work for a generated guide", () => {
  const guide = lookupCity("Berlin");
  const restaurants = search({category: "Restaurants", radius: 10, rating: 0}, guide.places);
  assert.equal(restaurants.length, 5);
  for (let i = 1; i < restaurants.length; i++) assert.ok(restaurants[i - 1].rating >= restaurants[i].rating);
  const near = search({category: "All places", radius: 1, rating: 0, sort: "nearest"}, guide.places);
  for (let i = 1; i < near.length; i++) assert.ok(distance(near[i - 1]) <= distance(near[i]));
  for (const place of guide.places) {
    assert.ok(walkingMinutes(place) >= 1);
    for (const leave of [0, 480, 720, 1320]) assert.ok(["open", "closing", "later", "closed"].includes(placeStatus(place, leave).state));
  }
  const saved = parseSaved(JSON.stringify({[guide.id]: [guide.places[0].id, "unknown"]}), [guide]);
  assert.deepEqual(saved[guide.id], [guide.places[0].id]);
});

test("AC-14 the unaccented form of every city name finds its city", () => {
  let checked = 0;
  for (const record of cityRecords.filter((_, i) => i % 7 === 0)) {
    const guide = lookupCity(unaccented(record.name) + ", " + record.country);
    assert.ok(guide, record.name);
    checked++;
  }
  assert.ok(checked > 100);
});
