"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {cities, search, parseHours, formatClock, formatHours, placeStatus, formatStatus} = require("../places.js");

const mannheim = cities.find(city => city.id === "mannheim").places;
const place = name => mannheim.find(candidate => candidate.name === name);
const at = (hours, minutes) => parseInt(hours, 10) * 60 + minutes;

test("AC-07 opening hours are read as minutes since midnight", () => {
  assert.deepEqual(parseHours("11:30-14:30 18:00-22:30"), [[690, 870], [1080, 1350]]);
  assert.deepEqual(parseHours("00:00-24:00"), [[0, 1440]]);
  assert.deepEqual(parseHours("18:00-02:00"), [[1080, 1560]]);
  assert.deepEqual(parseHours("07:05-09:00"), [[425, 540]]);
});

test("AC-07 clock times and opening hours are formatted for display", () => {
  assert.equal(formatClock(0), "00:00");
  assert.equal(formatClock(61), "01:01");
  assert.equal(formatClock(690), "11:30");
  assert.equal(formatClock(1439), "23:59");
  assert.equal(formatClock(1440), "24:00");
  assert.equal(formatClock(1443), "00:03");
  assert.equal(formatHours("11:30-14:30 18:00-22:30"), "11:30–14:30, 18:00–22:30");
  assert.equal(formatHours("00:00-24:00"), "Open all day");
  assert.equal(formatHours("18:00-02:00"), "18:00–02:00");
});

test("AC-07 a place is open in the minute it opens and closed in the minute it closes", () => {
  const quadrat = place("Quadrat Kitchen");
  const status = leave => formatStatus(placeStatus(quadrat, leave));
  assert.equal(status(at("11", 21)), "Arrive 11:29 · opens 11:30");
  assert.equal(placeStatus(quadrat, at("11", 21)).state, "later");
  assert.equal(status(at("11", 22)), "Arrive 11:30 · open until 14:30");
  assert.equal(placeStatus(quadrat, at("11", 22)).state, "open");
  assert.equal(status(at("13", 52)), "Arrive 14:00 · open until 14:30");
  assert.equal(status(at("13", 53)), "Arrive 14:01 · closes 14:30");
  assert.equal(placeStatus(quadrat, at("13", 53)).state, "closing");
  assert.equal(status(at("14", 21)), "Arrive 14:29 · closes 14:30");
  assert.equal(status(at("14", 22)), "Arrive 14:30 · opens 17:30");
  assert.equal(placeStatus(quadrat, at("14", 22)).state, "later");
});

test("AC-07 a place that has closed for the day opens tomorrow and arrival after midnight wraps", () => {
  const quadrat = place("Quadrat Kitchen");
  assert.equal(formatStatus(placeStatus(quadrat, at("22", 0))), "Arrive 22:08 · opens tomorrow 11:30");
  assert.equal(placeStatus(quadrat, at("22", 0)).state, "closed");
  assert.equal(formatStatus(placeStatus(quadrat, at("23", 55))), "Arrive 00:03 · opens 11:30");
});

test("AC-07 a place that is open all day is open at every arrival", () => {
  const hotel = place("Hotel Quadrat");
  assert.equal(formatStatus(placeStatus(hotel, at("12", 0))), "Arrive 12:20 · open all day");
  assert.equal(formatStatus(placeStatus(hotel, at("23", 50))), "Arrive 00:10 · open all day");
});

test("AC-07 opening hours across midnight count for the early hours of the next day", () => {
  const night = {east: 0, north: 0, hours: "18:00-02:00"};
  const status = leave => formatStatus(placeStatus(night, leave));
  assert.equal(status(at("01", 0)), "Arrive 01:00 · open until 02:00");
  assert.equal(status(at("01", 30)), "Arrive 01:30 · open until 02:00");
  assert.equal(status(at("01", 31)), "Arrive 01:31 · closes 02:00");
  assert.equal(status(at("02", 0)), "Arrive 02:00 · opens 18:00");
  assert.equal(status(at("18", 0)), "Arrive 18:00 · open until 02:00");
});

test("AC-07 the search lists only places that are open on arrival unless told otherwise", () => {
  const names = options => search({category: "All places", radius: 10, rating: 0, minutes: 15, ...options}, mannheim).map(candidate => candidate.name);
  const all = ["Neckar Table", "Quadrat Kitchen", "Planken Counter", "Fountain Walk"];
  assert.deepEqual(names({}), all);
  assert.deepEqual(names({leave: at("12", 0), openOnly: true}), all);
  assert.deepEqual(names({leave: at("14", 0), openOnly: true}), all);
  assert.deepEqual(names({leave: at("15", 0), openOnly: true}), ["Neckar Table", "Fountain Walk"]);
  assert.deepEqual(names({leave: at("15", 0), openOnly: false}), all);
  assert.deepEqual(names({leave: at("15", 0)}), all);
  assert.deepEqual(names({leave: at("22", 0), openOnly: true}), ["Fountain Walk"]);
});

test("AC-07 the walking time of the guide moves the arrival", () => {
  const barcelona = cities.find(city => city.id === "barcelona").places;
  const lunch = options => search({category: "Restaurants", radius: 10, rating: 0, ...options}, barcelona).map(candidate => candidate.name);
  assert.deepEqual(lunch({}), ["Olive Table", "Market Kitchen"]);
  assert.deepEqual(lunch({leave: at("09", 0), openOnly: true}), ["Market Kitchen"]);
});

test("AC-07 every place of every guide has valid opening hours", () => {
  for (const city of cities) {
    for (const candidate of city.places) {
      assert.equal(typeof candidate.hours, "string", city.name + " " + candidate.name);
      const intervals = parseHours(candidate.hours);
      assert.ok(intervals.length >= 1, candidate.name);
      for (const [start, end] of intervals) {
        assert.ok(start >= 0 && start < 1440 && end > start && end <= 1440 + 720, candidate.name + " " + candidate.hours);
      }
    }
  }
});
