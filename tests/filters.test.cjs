"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {describeFilters, hiddenFilterCount} = require("../places.js");

const defaults = {category: "All places", radius: 10, rating: 0};
const labels = options => describeFilters({...defaults, ...options}).map(chip => chip.label);

test("AC-12 filters at their defaults give no chips", () => {
  assert.deepEqual(describeFilters(defaults), []);
  assert.deepEqual(describeFilters({}), []);
  assert.deepEqual(describeFilters({...defaults, minutes: undefined, leave: undefined, maxPrice: undefined}), []);
});

test("AC-12 every filter that is not at its default gets a chip with a short label", () => {
  assert.deepEqual(labels({category: "Restaurants"}), ["Restaurants"]);
  assert.deepEqual(labels({radius: 5}), ["Within 5 km"]);
  assert.deepEqual(labels({radius: 20}), ["Within 20 km"]);
  assert.deepEqual(labels({rating: 4.5}), ["4.5+ stars"]);
  assert.deepEqual(labels({rating: 4}), ["4.0+ stars"]);
  assert.deepEqual(labels({minutes: 15}), ["Up to 15 min"]);
  assert.deepEqual(labels({leave: 900}), ["Leaving 15:00"]);
  assert.deepEqual(labels({leave: 0}), ["Leaving 00:00"]);
  assert.deepEqual(labels({maxPrice: 0}), ["Free only"]);
  assert.deepEqual(labels({maxPrice: 1}), ["Up to €"]);
  assert.deepEqual(labels({maxPrice: 2}), ["Up to €€"]);
  assert.deepEqual(labels({maxPrice: 3}), []);
});

test("AC-12 the chips keep a fixed order and name the filter they remove", () => {
  const all = describeFilters({category: "Restaurants", radius: 5, rating: 4.5, minutes: 15, leave: 900, maxPrice: 1});
  assert.deepEqual(all.map(chip => chip.key), ["category", "radius", "rating", "minutes", "leave", "price"]);
  assert.deepEqual(all.map(chip => chip.label),
    ["Restaurants", "Within 5 km", "4.5+ stars", "Up to 15 min", "Leaving 15:00", "Up to €"]);
});

test("AC-12 the number of active filters behind More filters counts distance, rating and price only", () => {
  assert.equal(hiddenFilterCount(defaults), 0);
  assert.equal(hiddenFilterCount({...defaults, category: "Stays", minutes: 15, leave: 900}), 0);
  assert.equal(hiddenFilterCount({...defaults, radius: 5}), 1);
  assert.equal(hiddenFilterCount({...defaults, radius: 5, rating: 4.5}), 2);
  assert.equal(hiddenFilterCount({...defaults, radius: 20, rating: 4.7, maxPrice: 0}), 3);
  assert.equal(hiddenFilterCount({...defaults, maxPrice: 3}), 0);
});
