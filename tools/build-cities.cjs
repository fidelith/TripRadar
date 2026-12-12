#!/usr/bin/env node
"use strict";
/*
 * Builds the city database `cities-data.js` from two GeoNames files.
 *
 *   node tools/build-cities.cjs --cities cities15000.txt --countries countryInfo.txt --out cities-data.js
 *
 * Source: GeoNames (https://www.geonames.org), files `cities15000.zip` and `countryInfo.txt` from
 * https://download.geonames.org/export/dump/, licence CC BY 4.0.
 *
 * Selection: every city with at least 500,000 inhabitants, every European city and every German city with at
 * least 100,000 and Venice. Cities are sorted by population. Each city is one row:
 * [id, name, country code, latitude, longitude, population, other names joined by "|"].
 */
const {readFileSync, writeFileSync} = require("node:fs");

const SOURCE = "City data: GeoNames (https://www.geonames.org), files cities15000 and countryInfo, licence CC BY 4.0. " +
  "Subset selected by tools/build-cities.cjs.";
const ALLOWED_EXTRAS = new Set(["Venice:IT"]);
/* Common other names, mostly German and English forms that differ from the GeoNames name. */
const OTHER_NAMES = {
  "Köln": ["Cologne"], "Munich": ["München", "Muenchen", "Munchen"], "Nuremberg": ["Nürnberg", "Nuernberg"],
  "Hannover": ["Hanover"], "Vienna": ["Wien"], "Zürich": ["Zurich"], "Geneva": ["Genf", "Genève"], "Bern": ["Berne"],
  "Rome": ["Rom", "Roma"], "Milan": ["Mailand", "Milano"], "Naples": ["Neapel", "Napoli"], "Venice": ["Venedig", "Venezia"],
  "Florence": ["Florenz", "Firenze"], "Turin": ["Torino"], "Genoa": ["Genua", "Genova"], "Prague": ["Prag", "Praha"],
  "Warsaw": ["Warschau", "Warszawa"], "Kraków": ["Krakau"], "Wrocław": ["Breslau"], "Brussels": ["Brüssel", "Bruxelles"],
  "Antwerp": ["Antwerpen"], "The Hague": ["Den Haag"], "Athens": ["Athen"], "Copenhagen": ["Kopenhagen", "København"],
  "Gothenburg": ["Göteborg"], "Moscow": ["Moskau"], "Saint Petersburg": ["Sankt Petersburg"], "Beijing": ["Peking"],
  "Lisbon": ["Lissabon"], "Sevilla": ["Seville"], "New York City": ["New York", "NYC"], "Cairo": ["Kairo"],
  "Mumbai": ["Bombay"], "Kolkata": ["Calcutta"], "Chennai": ["Madras"], "Ho Chi Minh City": ["Saigon"], "Yangon": ["Rangoon"],
  "Seoul": ["Soul"], "Tokyo": ["Tokio"], "Rio de Janeiro": ["Rio"], "Frankfurt am Main": ["Frankfurt"],
  "Freiburg im Breisgau": ["Freiburg"], "Ludwigshafen am Rhein": ["Ludwigshafen"], "Offenbach am Main": ["Offenbach"],
  "Mülheim": ["Mülheim an der Ruhr", "Muelheim an der Ruhr"], "Stuttgart": [], "Budapest": ["Budapest"], "Bucharest": ["Bukarest"],
  "Belgrade": ["Belgrad"], "Kyiv": ["Kiew", "Kiev"], "Edinburgh": ["Edinburg"], "Seville": []
};

function slugify(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/* countryInfo.txt: tab separated, comment lines start with "#"; column 0 is the code, 4 the name, 8 the continent. */
function parseCountries(text) {
  const countries = {};
  for (const line of text.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const columns = line.split("\t");
    countries[columns[0]] = {name: columns[4], continent: columns[8]};
  }
  return countries;
}

function buildCities(rows, countries) {
  const picked = [];
  for (const row of rows) {
    const code = row[8];
    const name = row[1];
    const population = Number(row[14] || 0);
    if (!countries[code]) continue;
    const european = countries[code].continent === "EU";
    if (population >= 500000 || (european && population >= 100000) || (code === "DE" && population >= 100000) ||
      ALLOWED_EXTRAS.has(`${name}:${code}`)) {
      picked.push({geonameId: row[0], name, ascii: row[2] || name, code, lat: Number(row[4]), lon: Number(row[5]), population});
    }
  }
  picked.sort((a, b) => b.population - a.population || a.name.localeCompare(b.name));
  const used = new Set();
  const usedCountries = {};
  const cities = picked.map(city => {
    let id = `${slugify(city.ascii)}-${city.code.toLowerCase()}`;
    if (used.has(id)) id += `-${city.geonameId}`;
    used.add(id);
    usedCountries[city.code] = countries[city.code].name;
    const aliases = [];
    if (city.ascii !== city.name) aliases.push(city.ascii);
    aliases.push(...(OTHER_NAMES[city.name] || []));
    return [id, city.name, city.code, Math.round(city.lat * 1e4) / 1e4, Math.round(city.lon * 1e4) / 1e4, city.population, aliases.join("|")];
  });
  return {source: SOURCE, countries: usedCountries, cities};
}

function main(argv) {
  const args = Object.fromEntries(argv.slice(2).reduce((pairs, value, i, all) =>
    value.startsWith("--") ? [...pairs, [value.slice(2), all[i + 1]]] : pairs, []));
  for (const required of ["cities", "countries", "out"]) if (!args[required]) throw new Error(`Missing --${required}`);
  const rows = readFileSync(args.cities, "utf8").split("\n").filter(Boolean).map(line => line.split("\t"));
  const data = buildCities(rows, parseCountries(readFileSync(args.countries, "utf8")));
  const body = data.cities.map(city => "  " + JSON.stringify(city)).join(",\n");
  const source = `/* ${SOURCE} Generated file, do not edit. */\n` +
    `var TripRadarCityData = {\n"source": ${JSON.stringify(data.source)},\n"countries": ${JSON.stringify(data.countries)},\n"cities": [\n${body}\n]};\n` +
    `if (typeof module !== "undefined" && module.exports) module.exports = TripRadarCityData;\n`;
  writeFileSync(args.out, source);
  console.log(`${args.out}: ${data.cities.length} cities in ${Object.keys(data.countries).length} countries, ${(source.length / 1024).toFixed(0)} KB`);
}

if (require.main === module) main(process.argv);
module.exports = {buildCities, parseCountries, slugify};
