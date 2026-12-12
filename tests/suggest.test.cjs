"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {suggestCities, cityRecords, normalize} = require("../guides.js");

const names = (query, limit) => suggestCities(query, limit).map(item => item.name);

test("AC-15 an empty field offers the hand-made guides first and then the largest cities", () => {
  for (const query of ["", "   ", undefined]) {
    const list = suggestCities(query);
    assert.equal(list.length, 8);
    assert.deepEqual(list.slice(0, 4).map(item => item.id), ["barcelona", "lisbon", "madrid", "mannheim"]);
    assert.ok(list.slice(0, 4).every(item => item.featured === true));
    assert.ok(list.slice(4).every(item => item.featured === false));
    const rest = list.slice(4).map(item => cityRecords.find(record => record.id === item.id).population);
    for (let i = 1; i < rest.length; i++) assert.ok(rest[i - 1] >= rest[i]);
    assert.equal(new Set(list.map(item => item.id)).size, 8);
  }
});

test("AC-15 typing ranks exact names, then names that start with the text, then words and then parts", () => {
  assert.equal(names("ber")[0], "Berlin");
  assert.equal(names("paris")[0], "Paris");
  assert.equal(names("new york")[0], "New York City");
  assert.ok(names("york").includes("New York City"));
  const list = suggestCities("mad", 8);
  assert.equal(list[0].id, "madrid");
  assert.equal(list[0].featured, true);
  for (const item of suggestCities("ham", 8)) assert.ok(normalize(item.name).includes("ham"));
  assert.equal(names("ham")[0], "Hamburg");
});

test("AC-15 accents, plain spellings and other names give the same city first", () => {
  for (const query of ["koln", "köln", "Köln", "koeln", "cologne", "Cologne"]) assert.equal(names(query)[0], "Köln", query);
  for (const query of ["munich", "münchen", "muenchen", "munchen"]) assert.equal(names(query)[0], "Munich", query);
  assert.equal(names("wien")[0], "Vienna");
  assert.equal(names("düsseldorf")[0], "Düsseldorf");
  assert.equal(names("duesseldorf")[0], "Düsseldorf");
});

test("AC-15 the country can be typed and a wrong country finds nothing", () => {
  assert.equal(names("paris fr")[0], "Paris");
  assert.equal(names("paris, france")[0], "Paris");
  assert.deepEqual(names("paris germany"), []);
  const barcelonas = suggestCities("barcelona", 8);
  assert.equal(barcelonas[0].id, "barcelona");
  assert.ok(barcelonas.some(item => item.country === "Venezuela"));
});

test("AC-15 the list holds at most the asked number of cities, nothing for nonsense and no duplicates", () => {
  assert.equal(suggestCities("a").length, 8);
  assert.equal(suggestCities("a", 3).length, 3);
  assert.equal(suggestCities("a", 20).length, 20);
  assert.deepEqual(suggestCities("zzzzzzz"), []);
  for (const query of ["", "a", "san", "new", "bar", "mad", "st"]) {
    const ids = suggestCities(query, 20).map(item => item.id);
    assert.equal(new Set(ids).size, ids.length, query);
  }
});

test("AC-15 every suggestion has a name and a country and the hand-made guides are marked", () => {
  for (const query of ["", "ber", "san", "mannheim", "lisbon", "tok"]) {
    for (const item of suggestCities(query, 20)) {
      assert.ok(item.id && item.name && item.country, JSON.stringify(item));
      assert.equal(typeof item.featured, "boolean");
      assert.equal(typeof item.highlight, "number");
    }
  }
  assert.equal(suggestCities("mannheim")[0].featured, true);
  assert.equal(suggestCities("paris")[0].featured, false);
});

test("AC-15 letters at the start of a name that match the text are emphasised", () => {
  assert.equal(suggestCities("ber")[0].highlight, 3);
  assert.equal(suggestCities("koln")[0].highlight, 4);
  assert.equal(suggestCities("KÖL")[0].highlight, 3);
  assert.equal(suggestCities("paris")[0].highlight, 5);
  assert.equal(suggestCities("cologne")[0].highlight, 0);
  assert.equal(suggestCities("")[0].highlight, 0);
});

test("AC-15 suggestions are fast enough for typing", () => {
  const started = Date.now();
  for (let i = 0; i < 300; i++) suggestCities(["ber", "san", "new y", "mü", "tok", "a", "st pe"][i % 7]);
  assert.ok(Date.now() - started < 1500, "took " + (Date.now() - started) + " ms");
});
