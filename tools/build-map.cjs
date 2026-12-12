#!/usr/bin/env node
"use strict";
/*
 * Builds a small offline map for one guide from an Overpass export (JSON with "out geom").
 *
 *   node tools/build-map.cjs --input export.json --out maps/mannheim.js --name mannheim \
 *     --lat 49.48361 --lon 8.47556 --extent 5200
 *
 * The map is projected to metres east and north of the origin, so it shares the coordinates of the places.
 * Ways outside the extent are dropped, points that leave it are trimmed and lines are simplified to 2 m.
 * The data are from OpenStreetMap (c) OpenStreetMap contributors, available under the ODbL.
 */
const {readFileSync, writeFileSync} = require("node:fs");

const EARTH_RADIUS = 6371008.8;
const TOLERANCE = 2;
const ATTRIBUTION = "© OpenStreetMap contributors (ODbL)";
const MAJOR = new Set(["motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link"]);
const MAIN = new Set(["secondary", "secondary_link", "tertiary", "tertiary_link"]);
const MINOR = new Set(["residential", "unclassified", "living_street", "pedestrian", "service"]);
const RIVER_WIDTH = {Rhein: 300, Neckar: 110};

function distanceToSegment(point, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared)) : 0;
  return Math.hypot(point.x - (from.x + t * dx), point.y - (from.y + t * dy));
}

/* Douglas-Peucker: keeps the end points and every point that is farther than the tolerance from the line. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const last = points.length - 1;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[last] = 1;
  const stack = [[0, last]];
  while (stack.length) {
    const [from, to] = stack.pop();
    let farthest = 0;
    let index = -1;
    for (let i = from + 1; i < to; i++) {
      const distance = distanceToSegment(points[i], points[from], points[to]);
      if (distance > farthest) { farthest = distance; index = i; }
    }
    if (farthest > tolerance) {
      keep[index] = 1;
      stack.push([from, index], [index, to]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/* One path: M x y, then relative l dx dy for every further point. */
function toPath(points, close) {
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) d += `l${points[i].x - points[i - 1].x} ${points[i].y - points[i - 1].y}`;
  return close ? d + "z" : d;
}

function buildMap(osm, {lat, lon, extent}) {
  const lat0 = lat * Math.PI / 180;
  const project = point => ({
    x: Math.round(EARTH_RADIUS * Math.cos(lat0) * (point.lon - lon) * Math.PI / 180),
    y: Math.round(EARTH_RADIUS * (point.lat - lat) * Math.PI / 180)
  });
  const inside = point => Math.abs(point.x) <= extent && Math.abs(point.y) <= extent;
  const withoutRepeats = points => points.filter((point, i) => !i || point.x !== points[i - 1].x || point.y !== points[i - 1].y);

  /* Runs of points that are inside the extent or next to a point inside, so a line still reaches the edge. */
  function runs(points) {
    const result = [];
    let run = [];
    points.forEach((point, i) => {
      const near = inside(point) || (i > 0 && inside(points[i - 1])) || (i < points.length - 1 && inside(points[i + 1]));
      if (near) run.push(point);
      else if (run.length) { result.push(run); run = []; }
    });
    if (run.length) result.push(run);
    return result;
  }
  function linePaths(points) {
    return runs(points).map(run => simplify(withoutRepeats(run), TOLERANCE)).filter(run => run.length > 1).map(run => toPath(run, false));
  }
  function areaPath(points) {
    const ring = withoutRepeats(points);
    if (ring.length > 1 && ring[0].x === ring[ring.length - 1].x && ring[0].y === ring[ring.length - 1].y) ring.pop();
    if (ring.length < 3 || !ring.some(inside)) return [];
    const simple = simplify(ring, TOLERANCE);
    return simple.length >= 3 ? [toPath(simple, true)] : [];
  }

  const layers = {water: [], parks: [], rail: [], minor: [], main: [], major: []};
  const rivers = [];
  for (const element of osm.elements) {
    const tags = element.tags || {};
    if (element.type !== "way" || !element.geometry) continue;
    const points = element.geometry.map(project);
    if (tags.highway) {
      const layer = MAJOR.has(tags.highway) ? "major" : MAIN.has(tags.highway) ? "main" : MINOR.has(tags.highway) ? "minor" : null;
      if (layer) layers[layer].push(...linePaths(points));
    } else if (tags.railway === "rail") {
      layers.rail.push(...linePaths(points));
    } else if (tags.waterway === "river" || tags.waterway === "canal") {
      const width = tags.waterway === "canal" ? 25 : RIVER_WIDTH[tags.name] || 80;
      for (const d of linePaths(points)) rivers.push({width, d});
    } else if (tags.natural === "water") {
      layers.water.push(...areaPath(points));
    } else if (tags.leisure === "park" || tags.leisure === "garden") {
      layers.parks.push(...areaPath(points));
    }
  }
  return {
    origin: {lat, lon},
    extent,
    layers: Object.fromEntries(Object.entries(layers).map(([name, paths]) => [name, paths.join("")])),
    rivers,
    attribution: ATTRIBUTION
  };
}

function main(argv) {
  const args = Object.fromEntries(argv.slice(2).reduce((pairs, value, i, all) =>
    value.startsWith("--") ? [...pairs, [value.slice(2), all[i + 1]]] : pairs, []));
  for (const required of ["input", "out", "name", "lat", "lon", "extent"]) {
    if (!args[required]) throw new Error(`Missing --${required}`);
  }
  const map = buildMap(JSON.parse(readFileSync(args.input, "utf8")),
    {lat: Number(args.lat), lon: Number(args.lon), extent: Number(args.extent)});
  const source = `/* Map of ${args.name}, generated by tools/build-map.cjs from OpenStreetMap data.\n` +
    `   ${ATTRIBUTION}. See maps/NOTICE.md. */\n` +
    `(globalThis.TripRadarMaps = globalThis.TripRadarMaps || {}).${args.name} = ${JSON.stringify(map)};\n` +
    `if (typeof module !== "undefined" && module.exports) module.exports = globalThis.TripRadarMaps;\n`;
  writeFileSync(args.out, source);
  const sizes = Object.entries(map.layers).map(([name, d]) => `${name} ${(d.length / 1024).toFixed(0)} KB`);
  console.log(`${args.out}: ${(source.length / 1024).toFixed(0)} KB, rivers ${map.rivers.length}, ${sizes.join(", ")}`);
}

if (require.main === module) main(process.argv);
module.exports = {buildMap};
