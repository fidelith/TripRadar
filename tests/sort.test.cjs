"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {cities, search} = require("../places.js");

const mannheim = cities.find(city => city.id === "mannheim").places;
const barcelona = cities.find(city => city.id === "barcelona").places;
const names = (options, catalog = mannheim) =>
  search({category: "All places", radius: 10, rating: 0, ...options}, catalog).map(place => place.name);

/* The Mannheim guide has 12 places, so the limit of ten cuts the last two of every order. */
test("AC-08 best rated is the default order with rating, reviews and name as tie-breaks", () => {
  const expected = ["Harbour Grill", "River Promenade", "Neckar Table", "Palace Garden", "Quadrat Kitchen",
    "Garden Guesthouse", "Ring Kitchen", "Observatory Roof", "Hotel Quadrat", "Planken Counter"];
  assert.deepEqual(names({}), expected);
  assert.deepEqual(names({sort: "rating"}), expected);
  assert.deepEqual(names({sort: "unknown"}), expected);
});

test("AC-08 nearest first sorts by straight-line distance and breaks ties by rating", () => {
  assert.deepEqual(names({sort: "nearest"}), ["Fountain Walk", "Quadrat Kitchen", "Planken Counter", "Neckar Table",
    "Ring Kitchen", "Hotel Quadrat", "Palace Garden", "Garden Guesthouse", "Campus Inn", "Harbour Grill"]);
  assert.deepEqual(names({sort: "nearest", category: "Restaurants"}),
    ["Quadrat Kitchen", "Planken Counter", "Neckar Table", "Ring Kitchen", "Harbour Grill"]);
  assert.deepEqual(names({sort: "nearest"}, barcelona),
    ["Gothic Passage", "Casa Lino", "Fountain Gardens", "Mosaic Terrace", "Patio Azul", "Olive Table", "Market Kitchen"]);
});

test("AC-08 lowest price sorts by price level and breaks ties by rating and reviews", () => {
  assert.deepEqual(names({sort: "price"}), ["River Promenade", "Palace Garden", "Fountain Walk", "Ring Kitchen",
    "Observatory Roof", "Planken Counter", "Campus Inn", "Neckar Table", "Quadrat Kitchen", "Garden Guesthouse"]);
  assert.deepEqual(names({sort: "price", category: "Restaurants"}),
    ["Ring Kitchen", "Planken Counter", "Neckar Table", "Quadrat Kitchen", "Harbour Grill"]);
});

test("AC-08 most reviewed sorts by the number of reviews and breaks ties by rating", () => {
  assert.deepEqual(names({sort: "reviews"}), ["Fountain Walk", "River Promenade", "Neckar Table", "Palace Garden",
    "Quadrat Kitchen", "Hotel Quadrat", "Ring Kitchen", "Planken Counter", "Garden Guesthouse", "Observatory Roof"]);
});

test("AC-08 a price limit lists only places at or below that level", () => {
  assert.deepEqual(names({maxPrice: 0}), ["River Promenade", "Palace Garden", "Fountain Walk"]);
  assert.deepEqual(names({maxPrice: 1}), ["River Promenade", "Palace Garden", "Ring Kitchen", "Observatory Roof",
    "Planken Counter", "Fountain Walk", "Campus Inn"]);
  assert.deepEqual(names({maxPrice: 2}), ["River Promenade", "Neckar Table", "Palace Garden", "Quadrat Kitchen",
    "Garden Guesthouse", "Ring Kitchen", "Observatory Roof", "Hotel Quadrat", "Planken Counter", "Fountain Walk"]);
  assert.deepEqual(names({maxPrice: 3}), names({}));
  assert.deepEqual(names({maxPrice: undefined}), names({}));
});

test("AC-08 sort order and price limit combine with the other filters", () => {
  assert.deepEqual(names({category: "Restaurants", maxPrice: 1, sort: "nearest"}), ["Planken Counter", "Ring Kitchen"]);
  assert.deepEqual(names({category: "Restaurants", maxPrice: 1, sort: "nearest", minutes: 15}), ["Planken Counter"]);
  assert.deepEqual(names({category: "Stays", maxPrice: 0}), []);
  assert.deepEqual(names({category: "Stays", sort: "price"}), ["Campus Inn", "Garden Guesthouse", "Hotel Quadrat"]);
  assert.deepEqual(names({category: "Restaurants", sort: "price", rating: 4.7}), ["Neckar Table", "Quadrat Kitchen", "Harbour Grill"]);
  assert.deepEqual(names({sort: "nearest", minutes: 15, leave: 900, openOnly: true}), ["Fountain Walk", "Neckar Table"]);
});

test("AC-08 the limit of ten places is applied after sorting", () => {
  const catalog = Array.from({length: 14}, (_, i) => ({
    ...barcelona[0], id: "p" + i, name: "P" + String(i).padStart(2, "0"), east: (14 - i) * 100, north: 0, rating: 4.0 + (i % 5) / 10, reviews: i
  }));
  const nearest = search({category: "Restaurants", radius: 10, sort: "nearest"}, catalog).map(place => place.name);
  assert.equal(nearest.length, 10);
  assert.equal(nearest[0], "P13");
  assert.equal(nearest[9], "P04");
});

test("AC-08 every place has a price level the sort and the filter understand", () => {
  for (const city of cities) {
    for (const place of city.places) {
      assert.ok(["Free", "€", "€€", "€€€"].includes(place.price), city.name + " " + place.name + " " + place.price);
    }
  }
});
