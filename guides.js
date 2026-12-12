/*
 * City guides for every city of the city database.
 *
 * The four hand-made guides in places.js (Barcelona, Lisbon, Madrid, Mannheim) take precedence. Every other city of
 * cities-data.js gets a generated guide of 12 fictional places. The places come from word lists and a pseudo-random
 * sequence that is seeded with the identifier of the city, so a city always gets the same places. They say nothing
 * about the real city.
 */
const TripRadarGuides = (() => {
  const Places = typeof TripRadar !== "undefined" ? TripRadar : require("./places.js");
  const Data = typeof TripRadarCityData !== "undefined" ? TripRadarCityData : require("./cities-data.js");

  const cityRecords = Data.cities.map(([id, name, countryCode, lat, lon, population, aliases]) => ({
    id, name, countryCode, country: Data.countries[countryCode], lat, lon, population, aliases: aliases ? aliases.split("|") : []
  }));

  /* ---- names: lower case, no accents, letters and digits only ---- */
  const FOLD = {"ø": "o", "æ": "ae", "œ": "oe", "đ": "d", "ł": "l", "ı": "i", "ð": "d", "þ": "th", "ß": "ss"};
  function normalize(text) {
    return String(text).toLowerCase().replace(/[øæœđłıðþß]/g, letter => FOLD[letter])
      .normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  /* ---- hand-made guides take precedence for their own cities ---- */
  const handMade = Places.cities;
  const handFor = record => handMade.find(guide => guide.name === record.name && guide.country === record.country);

  /* ---- generated guides ---- */
  function hash(text) {
    let value = 2166136261;
    for (const character of text) {
      value ^= character.codePointAt(0);
      value = Math.imul(value, 16777619);
    }
    return value >>> 0;
  }
  function randomFrom(seed) {
    let state = seed;
    return () => {
      state = (state + 0x6D2B79F5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const slug = text => normalize(text).replace(/ /g, "-");

  const RESTAURANT_ADJECTIVES = ["Olive", "Copper", "Maple", "Saffron", "Lantern", "Harbour", "Garden", "Blue Door", "Corner", "Market",
    "Juniper", "Amber", "Cedar", "Willow", "Plum", "Linden", "Pepper", "Barley", "Fig", "Quince"];
  const RESTAURANT_TYPES = [["Kitchen", "Seasonal lunch kitchen"], ["Table", "Neighbourhood bistro"], ["Bistro", "Small bistro"],
    ["Counter", "Sandwich and soup counter"], ["Grill", "Grill house"], ["Cafe", "Neighbourhood café"], ["Bakery", "Bakery and café"],
    ["Noodle Bar", "Noodle bar"], ["Tapas Bar", "Small plates bar"], ["Dining Room", "Dining room"]];
  const ATTRACTIONS = [["Old Town Walk", "Historic walk"], ["Riverside Promenade", "Riverside walk"], ["Cathedral Square", "Historic square"],
    ["Botanical Garden", "Botanical garden"], ["Museum Courtyard", "Museum courtyard"], ["Lookout Terrace", "Viewpoint"],
    ["Fountain Square", "Square with fountains"], ["Market Hall", "Covered market"], ["Harbour Walk", "Waterfront walk"],
    ["Castle Hill Path", "Hill path"], ["City Park", "City park"], ["Clock Tower Square", "Historic square"]];
  const STAY_ADJECTIVES = ["Central", "Garden", "Station", "Old Town", "Riverside", "Lantern", "Linden", "Maple", "Harbour", "Market"];
  const STAY_TYPES = [["Hotel", "City hotel"], ["Guesthouse", "Guesthouse"], ["Inn", "Budget hotel"], ["Rooms", "Boutique rooms"], ["Lodge", "Small lodge"]];
  const DESCRIPTIONS = {
    Restaurants: ["A short menu of the day and a few tables close to the centre.", "Quick lunches and a quiet back room, a short walk from the centre.",
      "Fresh bread, a small kitchen and a counter that faces the street."],
    Attractions: ["A pleasant stop for a short break between appointments.", "Benches, shade and a good view for an easy walk.",
      "Worth a short detour on foot when the weather is fine."],
    Stays: ["Quiet rooms with desks and a light breakfast.", "Simple, clean rooms close to the centre and to public transport.",
      "A small house with a courtyard and a shared breakfast table."]
  };
  const SETTINGS = {
    Restaurants: {near: 250, far: 2200, prices: ["€", "€€", "€€", "€€€"], images: ["olive", "market", "cedar", "hilltop"],
      hours: ["11:30-14:30 17:30-22:00", "12:00-22:00", "11:00-21:00", "17:00-23:00", "10:30-15:00", "12:00-15:30 19:00-23:00"]},
    Attractions: {near: 150, far: 3200, prices: ["Free", "Free", "€"], images: ["garden", "hilltop", "patio"],
      hours: ["00:00-24:00", "06:00-21:00", "10:00-20:00", "09:00-18:00"]},
    Stays: {near: 500, far: 3000, prices: ["€", "€€", "€€", "€€€"], images: ["hotel", "patio"],
      hours: ["00:00-24:00", "07:00-23:00", "06:00-22:00"]}
  };

  function generateGuide(record) {
    const random = randomFrom(hash(record.id));
    const pick = list => list[Math.floor(random() * list.length)];
    /* Distinct picks: draw until the name is new. The lists are larger than the number of picks. */
    const distinct = (count, make) => {
      const names = new Set();
      const result = [];
      while (result.length < count) {
        const item = make();
        if (!names.has(item.name)) { names.add(item.name); result.push(item); }
      }
      return result;
    };
    const restaurants = distinct(5, () => { const [word, kind] = pick(RESTAURANT_TYPES); return {name: `${pick(RESTAURANT_ADJECTIVES)} ${word}`, kind}; });
    const attractions = distinct(4, () => { const [name, kind] = pick(ATTRACTIONS); return {name, kind}; });
    const stays = distinct(3, () => { const [word, kind] = pick(STAY_TYPES); return {name: `${pick(STAY_ADJECTIVES)} ${word}`, kind}; });
    const places = [];
    for (const [category, items] of [["Restaurants", restaurants], ["Attractions", attractions], ["Stays", stays]]) {
      const settings = SETTINGS[category];
      for (const item of items) {
        const radius = settings.near + (settings.far - settings.near) * random();
        const angle = 2 * Math.PI * random();
        places.push({
          id: slug(item.name), name: item.name, category, kind: item.kind,
          east: Math.round(radius * Math.sin(angle)), north: Math.round(radius * Math.cos(angle)),
          rating: (40 + Math.floor(random() * 10)) / 10, reviews: 30 + Math.floor(random() * 371),
          price: pick(settings.prices), hours: pick(settings.hours), image: pick(settings.images),
          description: pick(DESCRIPTIONS[category])
        });
      }
    }
    return {id: record.id, name: record.name, country: record.country, region: "", aliases: [], origin: "City centre",
      lat: record.lat, lon: record.lon, hero: null, generated: true, places};
  }

  const generated = new Map();
  function guideFor(record) {
    const hand = handFor(record);
    if (hand) return hand;
    if (!generated.has(record.id)) generated.set(record.id, generateGuide(record));
    return generated.get(record.id);
  }
  function guideById(id) {
    const hand = handMade.find(guide => guide.id === id);
    if (hand) return hand;
    const record = cityRecords.find(candidate => candidate.id === id);
    return record ? guideFor(record) : undefined;
  }

  /* ---- lookup by name, name with country, plain spelling or another name ---- */
  function lookupCity(input) {
    const query = normalize(input);
    if (!query) return undefined;
    const hand = Places.resolveCity(String(input));
    if (hand) return hand;
    let best;
    for (const record of cityRecords) {
      const country = normalize(record.country);
      const match = [record.name, ...record.aliases].some(name => {
        const key = normalize(name);
        return query === key || query === `${key} ${country}`;
      });
      if (match && (!best || record.population > best.population)) best = record;
    }
    return best ? guideFor(best) : undefined;
  }

  /* ---- suggestions while typing: exact name, then names that start with the text, then words, then parts ---- */
  const populationOf = guide => (cityRecords.find(record => record.name === guide.name && record.country === guide.country) || {population: 0}).population;
  const entries = [
    ...handMade.map(guide => ({id: guide.id, name: guide.name, country: guide.country, featured: true, population: populationOf(guide),
      keys: [guide.name, ...(guide.aliases || [])].map(normalize), full: normalize(`${guide.name} ${guide.country}`)})),
    ...cityRecords.filter(record => !handFor(record)).map(record => ({id: record.id, name: record.name, country: record.country,
      featured: false, population: record.population, keys: [record.name, ...record.aliases].map(normalize),
      full: normalize(`${record.name} ${record.country}`)}))
  ];
  function rankOf(entry, query) {
    if (entry.keys.includes(query) || entry.full === query) return 0;
    if (entry.keys.some(key => key.startsWith(query)) || entry.full.startsWith(query)) return 1;
    if (entry.keys.some(key => key.split(" ").slice(1).some(word => word.startsWith(query)))) return 2;
    if (entry.keys.some(key => key.includes(query))) return 3;
    return -1;
  }
  /* Number of leading letters of the name that the text matches, for the emphasis in the list. */
  function highlightOf(name, query) {
    if (!query) return 0;
    for (let length = 1; length <= name.length; length++) if (normalize(name.slice(0, length)) === query) return length;
    return 0;
  }
  function suggestCities(text, limit = 8) {
    const query = normalize(text || "");
    const byPopularity = (a, b) => Number(b.featured) - Number(a.featured) || b.population - a.population || a.name.localeCompare(b.name);
    let chosen;
    if (!query) {
      /* The hand-made guides in their own order, then the cities with the most inhabitants. */
      chosen = [...entries.filter(entry => entry.featured), ...entries.filter(entry => !entry.featured).sort(byPopularity)];
    } else {
      chosen = entries.map(entry => ({entry, rank: rankOf(entry, query)})).filter(item => item.rank >= 0)
        .sort((a, b) => a.rank - b.rank || byPopularity(a.entry, b.entry)).map(item => item.entry);
    }
    return chosen.slice(0, limit).map(entry => ({id: entry.id, name: entry.name, country: entry.country, featured: entry.featured,
      highlight: highlightOf(entry.name, query)}));
  }

  return {cityRecords, normalize, lookupCity, guideById, generateGuide, suggestCities, featured: handMade};
})();
if (typeof module !== "undefined" && module.exports) module.exports = TripRadarGuides;
