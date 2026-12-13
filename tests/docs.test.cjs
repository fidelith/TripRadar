"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync, readdirSync, existsSync} = require("node:fs");
const {join} = require("node:path");

const root = join(__dirname, "..");
const read = file => readFileSync(join(root, file), "utf8");
const readme = read("README.md");
const roadmap = read("docs/ROADMAP.md");
const log = read("docs/AI-LOG.md");
const ux = read("docs/UX-PRINCIPLES.md");
const sheet = read("docs/USABILITY-TEST-FILTERS.md");
const workflow = read(".github/workflows/acceptance.yml");
const data = require("../cities-data.js");
const pad = number => String(number).padStart(2, "0");

test("the README names the real number of cities and countries", () => {
  const cities = data.cities.length.toLocaleString("en-US");
  const countries = Object.keys(data.countries).length;
  assert.ok(readme.includes(`${cities} cities`), `${cities} cities`);
  assert.ok(readme.includes(`${countries} countries`), `${countries} countries`);
  assert.ok(roadmap.includes(`${cities} cities`), "roadmap " + cities);
});

test("the README has no outdated statements", () => {
  for (const stale of ["Barcelona, Lisbon and Madrid. Barcelona opens", "Each new guide has three restaurants", "Later commits only change documentation and test tags",
    "Select **Restaurants**, choose **10 km** and leave", "Results are ranked by rating, then review count, with a maximum of ten", "list of the browser", "datalist"]) {
    assert.ok(!readme.includes(stale), stale);
  }
  assert.match(readme, /four curated guides/i);
  assert.match(readme, /generated guide/i);
  assert.match(readme, /More filters/);
});

test("every requirement from AC-01 to AC-37 has a row in the traceability table", () => {
  for (let number = 1; number <= 37; number++) {
    assert.ok(readme.includes(`AC-${pad(number)}`), `AC-${pad(number)}`);
  }
  for (const number of [1, 2, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37]) {
    assert.match(readme, new RegExp(`\\| AC-${pad(number)}[: ]`), `row for AC-${pad(number)}`);
  }
  assert.match(readme, /\| AC-05 \(radar\) and AC-06/);
});

test("every test file is described in the README and run by the workflow", () => {
  const files = readdirSync(join(root, "tests")).filter(name => name.endsWith(".test.cjs"));
  assert.ok(files.length >= 12, files.join(", "));
  for (const file of files) {
    assert.ok(readme.includes(`node tests/${file}`), `README ${file}`);
    assert.ok(workflow.includes(`tests/${file}`), `workflow ${file}`);
  }
  assert.ok(workflow.includes("tests/acceptance.robot"));
});

test("the workflow also runs when the documentation changes", () => {
  assert.ok(workflow.includes("'*.md'"));
  assert.ok(workflow.includes("'docs/**'"));
});

test("the roadmap lists every step and promises nothing that was not built", () => {
  for (let number = 3; number <= 37; number++) assert.ok(roadmap.includes(`AC-${pad(number)}`), `AC-${pad(number)}`);
  assert.ok(!roadmap.includes("abgegebene"));
  assert.ok(!roadmap.includes("Honest ranking"));
  assert.ok(!/\| planned \|/.test(roadmap), "no step is still planned");
  assert.match(roadmap, /## Not built/);
});

test("the AI log has an entry for every step", () => {
  for (const token of ["Roadmap", "AC-03", "AC-04", "AC-05", "AC-06", "Radar on request", "AC-07", "AC-08", "Radar and map removed", "AC-09", "AC-10",
    "AC-11", "AC-12", "AC-13", "AC-14", "AC-15", "AC-16", "AC-17", "AC-18", "AC-19", "AC-20", "AC-21", "AC-22", "AC-23", "AC-24", "AC-25", "AC-26", "AC-27", "AC-28", "AC-29", "AC-30", "AC-31", "AC-32", "AC-33", "AC-34", "AC-35", "AC-36", "AC-37", "documentation"]) {
    assert.ok(log.includes(`| ${token}`) || log.includes(token), token);
  }
});

test("the README lists the files of the project and they exist", () => {
  for (const path of ["index.html", "style.css", "social.css", "app.js", "places.js", "cities-data.js", "guides.js", "social.js", "shell.js", "assets/", "tools/", "tests/", "docs/", ".github/"]) {
    assert.ok(readme.includes("`" + path + "`") || readme.includes("`" + path.replace(/\/$/, "") + "`"), path);
    assert.ok(existsSync(join(root, path)), path + " exists");
  }
});

test("the README links only to files that exist", () => {
  const targets = [...readme.matchAll(/\]\((?!https?:|#)([^)#]+)(?:#[^)]*)?\)/g)].map(match => match[1]);
  assert.ok(targets.length >= 5);
  for (const target of targets) assert.ok(existsSync(join(root, target)), target);
});

test("the README names the sources, licences and the browsers that were used", () => {
  for (const word of ["GeoNames", "CC BY 4.0", "AI-generated", "Chrome", "plain HTTP"]) assert.ok(readme.includes(word), word);
});

test("the UX page covers the search bar and the selection lists and the test sheet covers them too", () => {
  for (const word of ["combobox", "Selection lists", "Search bar"]) assert.ok(ux.includes(word), word);
  assert.match(sheet, /Cologne|Köln/);
  assert.match(sheet, /sort/i);
});
