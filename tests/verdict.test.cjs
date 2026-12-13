"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {cities, compareVerdict, formatVerdict} = require("../places.js");

const mannheim = cities.find(city => city.id === "mannheim").places;
const pick = (...names) => names.map(name => mannheim.find(place => place.name === name));
const at = (hours, minutes) => hours * 60 + minutes;
const lunch = () => pick("Quadrat Kitchen", "Neckar Table", "Planken Counter");

test("AC-09 the best value of each row is marked and ties share the mark", () => {
  const {best} = compareVerdict(lunch());
  assert.deepEqual(best.distance, ["quadrat-kitchen"]);
  assert.deepEqual(best.walking, ["quadrat-kitchen"]);
  assert.deepEqual(best.rating, ["neckar-table"]);
  assert.deepEqual(best.reviews, ["neckar-table"]);
  assert.deepEqual(best.price, ["planken-counter"]);
  const far = compareVerdict(pick("Fountain Walk", "Harbour Grill")).best;
  assert.deepEqual(far.distance, ["fountain-walk"]);
  assert.deepEqual(far.rating, ["harbour-grill"]);
  assert.deepEqual(far.reviews, ["fountain-walk"]);
  assert.deepEqual(far.price, ["fountain-walk"]);
  const shared = compareVerdict(pick("Palace Garden", "River Promenade", "Planken Counter")).best;
  assert.deepEqual(shared.price, ["palace-garden", "river-promenade"]);
});

test("AC-09 a row where every place has the same value has no mark", () => {
  const {best} = compareVerdict(pick("Quadrat Kitchen", "Neckar Table"));
  assert.deepEqual(best.price, []);
  assert.deepEqual(best.walking, ["quadrat-kitchen"]);
  const tied = compareVerdict(pick("Palace Garden", "River Promenade")).best;
  assert.deepEqual(tied.price, []);
  const two = compareVerdict(pick("Quadrat Kitchen", "Hotel Quadrat")).best;
  assert.deepEqual(two.price, []);
});

test("AC-09 the places with the best total of points is the pick and the reasons name its strict wins", () => {
  const verdict = compareVerdict(lunch());
  assert.equal(verdict.pick.name, "Quadrat Kitchen");
  assert.deepEqual(verdict.reasons, ["shortest walk (8 min)"]);
  assert.equal(verdict.note, "");
  assert.equal(formatVerdict(verdict), "Our pick: Quadrat Kitchen — shortest walk (8 min)");
  const far = compareVerdict(pick("Fountain Walk", "Harbour Grill"));
  assert.equal(far.pick.name, "Fountain Walk");
  assert.deepEqual(far.reasons, ["shortest walk (3 min)", "free"]);
  assert.equal(formatVerdict(far), "Our pick: Fountain Walk — shortest walk (3 min), free");
});

test("AC-09 ties are broken by rating, then distance, then name and a close call says so", () => {
  const base = {category: "Restaurants", kind: "Test", rating: 4.5, reviews: 10, price: "€", hours: "00:00-24:00", description: "x"};
  const a = {...base, id: "a", name: "A", east: 0, north: 500};
  const b = {...base, id: "b", name: "B", east: 0, north: 510};
  const verdict = compareVerdict([b, a]);
  assert.equal(verdict.pick.name, "A");
  assert.deepEqual(verdict.reasons, ["a close call, decided by rating and distance"]);
  const better = compareVerdict([{...b, rating: 4.6}, a]);
  assert.equal(better.pick.name, "B");
  const sameDistance = compareVerdict([{...b, name: "Z", north: 500}, {...a, name: "M"}]);
  assert.equal(sameDistance.pick.name, "M");
});

test("AC-09 with a time to leave only places open on arrival are considered", () => {
  const only = compareVerdict(lunch(), at(15, 0));
  assert.equal(only.pick.name, "Neckar Table");
  assert.deepEqual(only.reasons, ["the only place open on arrival"]);
  assert.equal(formatVerdict(only), "Our pick: Neckar Table — the only place open on arrival");
  const allOpen = compareVerdict(lunch(), at(12, 0));
  assert.equal(allOpen.pick.name, "Quadrat Kitchen");
  assert.deepEqual(allOpen.reasons, ["shortest walk (8 min)"]);
  const left = compareVerdict(pick("Quadrat Kitchen", "Neckar Table", "Harbour Grill"), at(17, 0));
  assert.equal(left.pick.name, "Neckar Table");
  assert.deepEqual(left.reasons, ["shortest walk (15 min)", "lowest price (€€)", "open on arrival"]);
  assert.equal(formatVerdict(left), "Our pick: Neckar Table — shortest walk (15 min), lowest price (€€), open on arrival");
});

test("AC-09 when no place is open on arrival all are considered and the verdict says so", () => {
  const closed = compareVerdict(lunch(), at(22, 0));
  assert.equal(closed.pick.name, "Quadrat Kitchen");
  assert.equal(closed.note, "None of these places is open on arrival.");
  assert.equal(formatVerdict(closed), "Our pick: Quadrat Kitchen — shortest walk (8 min). None of these places is open on arrival.");
});
