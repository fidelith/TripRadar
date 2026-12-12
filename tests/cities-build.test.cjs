"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {buildCities, parseCountries, slugify} = require("../tools/build-cities.cjs");

/* A GeoNames row has 19 columns: id, name, ascii name, alternate names, latitude, longitude, class, code, country, ...,
   population at index 14. Only the columns the build reads are filled. */
const row = (id, name, ascii, country, population, lat = 1, lon = 2) => {
  const columns = new Array(19).fill("");
  Object.assign(columns, {0: String(id), 1: name, 2: ascii, 4: String(lat), 5: String(lon), 8: country, 14: String(population)});
  return columns;
};
const line = (...fields) => fields.join("\t");
const countries = parseCountries([
  "#ISO\tISO3\tNumeric\tfips\tCountry\tCapital\tArea\tPopulation\tContinent",
  line("XX", "XXX", "1", "", "Xland", "Xcap", "1", "1", "AS"),
  line("FR", "FRA", "2", "", "France", "Paris", "1", "1", "EU"),
  line("DE", "DEU", "3", "", "Germany", "Berlin", "1", "1", "EU"),
  line("IT", "ITA", "4", "", "Italy", "Rome", "1", "1", "EU"),
  line("ES", "ESP", "5", "", "Spain", "Madrid", "1", "1", "EU"),
  line("VE", "VEN", "6", "", "Venezuela", "Caracas", "1", "1", "SA"),
  line("US", "USA", "7", "", "United States", "Washington", "1", "1", "NA"),
  line("JP", "JPN", "8", "", "Japan", "Tokyo", "1", "1", "AS")
].join("\n"));

test("AC-14 the country file is read into names and continents", () => {
  assert.deepEqual(countries.FR, {name: "France", continent: "EU"});
  assert.deepEqual(countries.VE, {name: "Venezuela", continent: "SA"});
  assert.equal(countries.ZZ, undefined);
});

test("AC-14 identifiers are lower-case slugs of the plain name and the country", () => {
  assert.equal(slugify("Köln"), "koln");
  assert.equal(slugify("New York City"), "new-york-city");
  assert.equal(slugify("Saint-Étienne"), "saint-etienne");
  assert.equal(slugify("  Rio  de Janeiro "), "rio-de-janeiro");
});

test("AC-14 the selection keeps large cities, European cities from 100,000, German cities from 100,000 and Venice", () => {
  const data = buildCities([
    row(1, "Bigcity", "Bigcity", "XX", 600000),
    row(2, "Smalltown", "Smalltown", "FR", 90000),
    row(3, "Euro100", "Euro100", "FR", 120000),
    row(4, "Asia400", "Asia400", "JP", 400000),
    row(5, "Heidelberg", "Heidelberg", "DE", 143345),
    row(6, "Venice", "Venice", "IT", 51298),
    row(7, "Tiny", "Tiny", "DE", 99999),
    row(8, "Exactly500", "Exactly500", "JP", 500000)
  ], countries);
  assert.deepEqual(data.cities.map(city => city[1]), ["Bigcity", "Exactly500", "Heidelberg", "Euro100", "Venice"]);
});

test("AC-14 the cities are sorted by population and carry rounded coordinates", () => {
  const data = buildCities([
    row(1, "Aaa", "Aaa", "XX", 700000, 12.345678, -98.765432),
    row(2, "Bbb", "Bbb", "XX", 900000),
    row(3, "Ccc", "Ccc", "XX", 700000)
  ], countries);
  assert.deepEqual(data.cities.map(city => city[1]), ["Bbb", "Aaa", "Ccc"]);
  assert.deepEqual(data.cities[1], ["aaa-xx", "Aaa", "XX", 12.3457, -98.7654, 700000, ""]);
});

test("AC-14 a plain spelling and a short curated list of other names become aliases", () => {
  const data = buildCities([
    row(10, "Köln", "Koeln", "DE", 1024621),
    row(11, "Munich", "Munich", "DE", 1505005),
    row(12, "Venice", "Venice", "IT", 51298),
    row(13, "Wien", "Wien", "XX", 1600000),
    row(14, "Vienna", "Vienna", "XX", 1691468)
  ], countries);
  const alias = name => data.cities.find(city => city[1] === name)[6];
  assert.equal(alias("Köln"), "Koeln|Cologne");
  assert.equal(alias("Munich"), "München|Muenchen|Munchen");
  assert.equal(alias("Venice"), "Venedig|Venezia");
  assert.equal(alias("Vienna"), "Wien");
  assert.equal(alias("Wien"), "");
});

test("AC-14 identifiers stay unique: the same name in another country or the same country gets a suffix only when needed", () => {
  const data = buildCities([
    row(20, "Valencia", "Valencia", "ES", 824340),
    row(21, "Valencia", "Valencia", "VE", 1500000),
    row(22, "Springfield", "Springfield", "US", 650000),
    row(23, "Springfield", "Springfield", "US", 600000)
  ], countries);
  assert.deepEqual(data.cities.map(city => city[0]), ["valencia-ve", "valencia-es", "springfield-us", "springfield-us-23"]);
});

test("AC-14 only the countries in use are listed and the file names its source and licence", () => {
  const data = buildCities([row(1, "Bigcity", "Bigcity", "XX", 600000), row(2, "Euro", "Euro", "FR", 200000)], countries);
  assert.deepEqual(data.countries, {XX: "Xland", FR: "France"});
  assert.match(data.source, /GeoNames/);
  assert.match(data.source, /CC BY 4\.0/);
});
