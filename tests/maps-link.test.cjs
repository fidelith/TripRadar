"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {cities, distance, placePosition, detectPlatform, mapsUrl, mapsLabel} = require("../places.js");

const city = id => cities.find(candidate => candidate.id === id);
const place = (cityId, name) => city(cityId).places.find(candidate => candidate.name === name);

/* Expected positions were calculated separately (spherical earth, radius 6,371,008.8 m, five decimals). */
test("AC-10 each guide has an origin and a place lies at its offset from it", () => {
  assert.deepEqual(placePosition(city("mannheim"), place("mannheim", "Quadrat Kitchen")), {lat: 49.48721, lon: 8.47971});
  assert.deepEqual(placePosition(city("mannheim"), place("mannheim", "Neckar Table")), {lat: 49.49052, lon: 8.48353});
  assert.deepEqual(placePosition(city("mannheim"), place("mannheim", "Hotel Quadrat")), {lat: 49.47192, lon: 8.47556});
  assert.deepEqual(placePosition(city("barcelona"), place("barcelona", "Olive Table")), {lat: 41.38703, lon: 2.05015});
  assert.deepEqual(placePosition(city("barcelona"), place("barcelona", "Market Kitchen")), {lat: 41.45898, lon: 2.24193});
  assert.deepEqual(placePosition(city("barcelona"), place("barcelona", "Hilltop Grill")), {lat: 41.51653, lon: 2.04055});
  assert.deepEqual(placePosition(city("lisbon"), place("lisbon", "Tile Table")), {lat: 38.72253, lon: -9.131});
  assert.deepEqual(placePosition(city("madrid"), place("madrid", "Saffron Counter")), {lat: 40.42301, lon: -3.69777});
});

test("AC-10 the link format fits the maps app of the device", () => {
  const position = {lat: 49.48721, lon: 8.47971};
  assert.equal(mapsUrl("ios", position, "Quadrat Kitchen"), "https://maps.apple.com/?ll=49.48721,8.47971&q=Quadrat%20Kitchen");
  assert.equal(mapsUrl("android", position, "Quadrat Kitchen"), "geo:49.48721,8.47971?q=49.48721,8.47971(Quadrat%20Kitchen)");
  assert.equal(mapsUrl("web", position, "Quadrat Kitchen"), "https://www.google.com/maps/search/?api=1&query=49.48721,8.47971");
  assert.equal(mapsUrl("unknown", position, "Quadrat Kitchen"), mapsUrl("web", position, "Quadrat Kitchen"));
  assert.equal(mapsUrl("ios", {lat: 1, lon: -2}, "Café & Bar"), "https://maps.apple.com/?ll=1,-2&q=Caf%C3%A9%20%26%20Bar");
  assert.equal(mapsLabel("ios"), "Open in Apple Maps");
  assert.equal(mapsLabel("android"), "Open in Maps");
  assert.equal(mapsLabel("web"), "Open in Google Maps");
});

test("AC-10 the platform is read from the user agent and the touch points", () => {
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
  const ipad = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15";
  const android = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";
  const windows = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
  const linux = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/124.0.0.0 Safari/537.36";
  assert.equal(detectPlatform(iphone, 5), "ios");
  assert.equal(detectPlatform(ipad, 5), "ios");
  assert.equal(detectPlatform(ipad, 0), "web");
  assert.equal(detectPlatform(android, 5), "android");
  assert.equal(detectPlatform(windows, 0), "web");
  assert.equal(detectPlatform(linux, 0), "web");
  assert.equal(detectPlatform("", 0), "web");
  assert.equal(detectPlatform(undefined, undefined), "web");
});

test("AC-10 every place of every guide gets a position that matches its distance from the origin", () => {
  const haversine = (a, b) => {
    const rad = degrees => degrees * Math.PI / 180;
    const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
    return 2 * 6371008.8 * Math.asin(Math.sqrt(h));
  };
  for (const guide of cities) {
    assert.ok(Math.abs(guide.lat) <= 90 && Math.abs(guide.lon) <= 180, guide.name);
    for (const candidate of guide.places) {
      const position = placePosition(guide, candidate);
      assert.ok(Number.isFinite(position.lat) && Number.isFinite(position.lon), candidate.name);
      const apart = haversine({lat: guide.lat, lon: guide.lon}, position);
      assert.ok(Math.abs(apart - distance(candidate)) <= Math.max(5, distance(candidate) * 0.01), `${guide.name} ${candidate.name} ${apart} ${distance(candidate)}`);
    }
  }
});
