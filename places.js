/* Fictional east/north offsets in metres, relative to each guide's named origin. */
const TripRadar = (() => {
  const places = [
    {id: "olive", name: "Olive Table", category: "Restaurants", kind: "Mediterranean bistro",
      east: -9999, north: 0, rating: 4.8, reviews: 184, price: "€€", image: "olive",
      hours: "12:00-23:00",
      description: "A leafy terrace, a small seasonal menu and long lunches built around vegetables, olive oil and fresh bread."},
    {id: "market", name: "Market Kitchen", category: "Restaurants", kind: "Market tapas",
      east: 6000, north: 8000, rating: 4.6, reviews: 267, price: "€€", image: "market",
      hours: "09:00-16:00",
      description: "Pull up a stool at the market counter for grilled peppers, pan con tomate and a changing selection of small plates."},
    {id: "cedar", name: "Cedar Cafe", category: "Restaurants", kind: "Neighbourhood café",
      east: 0, north: 10001, rating: 4.5, reviews: 93, price: "€", image: "cedar",
      hours: "07:30-18:00",
      description: "A quiet café with a tiled counter, fresh pastries and a few tables for a slow breakfast."},
    {id: "hilltop", name: "Hilltop Grill", category: "Restaurants", kind: "Hillside grill",
      east: -10800, north: 14400, rating: 4.7, reviews: 121, price: "€€€", image: "hilltop",
      hours: "18:00-24:00",
      description: "An open-air grill above the city with charcoal-roasted vegetables and a shaded terrace overlooking the hills."},
    {id: "mosaic", name: "Mosaic Terrace", category: "Attractions", kind: "Scenic viewpoint",
      east: 2400, north: 3200, rating: 4.9, reviews: 326, price: "€", image: "mosaic",
      hours: "09:00-20:00",
      description: "Curved mosaic benches frame a broad view across terracotta rooftops. The terrace is a good stop for an unhurried afternoon."},
    {id: "arcade", name: "Gothic Passage", category: "Attractions", kind: "Historic architecture",
      east: 0, north: -850, rating: 4.7, reviews: 212, price: "Free", image: "gothic",
      hours: "00:00-24:00",
      description: "Follow a narrow stone passage beneath a carved bridge. Small architectural details reward a slower walk."},
    {id: "garden", name: "Fountain Gardens", category: "Attractions", kind: "City garden",
      east: 1800, north: 0, rating: 4.4, reviews: 109, price: "Free", image: "garden",
      hours: "06:00-22:00",
      description: "A tree-lined garden with shady benches, gravel paths and a fountain at the end of the main walk."},
    {id: "linen", name: "Casa Lino", category: "Stays", kind: "Design hotel",
      east: -1200, north: 0, rating: 4.8, reviews: 148, price: "€€€", image: "hotel",
      hours: "00:00-24:00",
      description: "A small design hotel with warm timber, linen bedding and a quiet reading corner in each room."},
    {id: "patio", name: "Patio Azul", category: "Stays", kind: "Courtyard guesthouse",
      east: 0, north: 6000, rating: 4.5, reviews: 86, price: "€€", image: "patio",
      hours: "07:00-23:00",
      description: "Blue shutters open onto a plant-filled courtyard at this intimate guesthouse with a shared breakfast table."}
  ];
  const cities = [
    {id: "barcelona", name: "Barcelona", country: "Spain", region: "Catalonia",
      aliases: [], origin: "Plaça de Catalunya", lat: 41.38703, lon: 2.17001, hero: "barcelona", places},
    {id: "lisbon", name: "Lisbon", country: "Portugal", region: "",
      aliases: ["Lisboa"], origin: "Rossio Square", lat: 38.7139, lon: -9.1393, hero: "lisbon",
      places: [
        {id: "tile-table", name: "Tile Table", category: "Restaurants", kind: "Portuguese lunch counter",
          east: 720, north: 960, rating: 4.8, reviews: 182, price: "€€", image: "market",
          hours: "12:00-15:30 19:00-23:00",
          description: "Grilled sardines and lemon potatoes come straight from the stove to a blue-tiled lunch counter."},
        {id: "quay-kitchen", name: "Quay Kitchen", category: "Restaurants", kind: "Riverside bistro",
          east: 3000, north: -4000, rating: 4.6, reviews: 97, price: "€€", image: "olive",
          hours: "12:00-23:00",
          description: "Take a terrace seat for a bowl of seafood rice with coriander and a view of the water."},
        {id: "almond-window", name: "Almond Window", category: "Restaurants", kind: "Neighbourhood bakery",
          east: -5001, north: 0, rating: 4.9, reviews: 63, price: "€", image: "cedar",
          hours: "07:00-17:00",
          description: "An almond tart and a short coffee are the house pairing at this small bakery."},
        {id: "ridge-terrace", name: "Ridge Terrace", category: "Attractions", kind: "Hilltop lookout",
          east: 900, north: 1200, rating: 4.8, reviews: 211, price: "Free", image: "lisbon",
          hours: "00:00-24:00",
          description: "Terracotta rooftops lead the eye down to the Tagus from a long stone bench."},
        {id: "citrus-court", name: "Citrus Court", category: "Attractions", kind: "Courtyard garden",
          east: -1800, north: 0, rating: 4.5, reviews: 74, price: "Free", image: "garden",
          hours: "08:00-19:00",
          description: "A gravel path winds past orange trees and a low fountain in a sheltered courtyard."},
        {id: "azul-rooms", name: "Azul Rooms", category: "Stays", kind: "Townhouse guesthouse",
          east: 0, north: 850, rating: 4.7, reviews: 105, price: "€€", image: "patio",
          hours: "00:00-24:00",
          description: "Shuttered rooms open onto a courtyard where breakfast is served under a fig tree."},
        {id: "loft-do-sol", name: "Loft do Sol", category: "Stays", kind: "Small design hotel",
          east: 2400, north: 3200, rating: 4.6, reviews: 89, price: "€€€", image: "hotel",
          hours: "08:00-22:00",
          description: "Light timber, linen curtains and deep window seats fill the upper floor of a hillside house."}
      ]},
    {id: "madrid", name: "Madrid", country: "Spain", region: "",
      aliases: [], origin: "Puerta del Sol", lat: 40.41689, lon: -3.70379, hero: "madrid",
      places: [
        {id: "saffron-counter", name: "Saffron Counter", category: "Restaurants", kind: "Market tapas",
          east: 510, north: 680, rating: 4.8, reviews: 246, price: "€€", image: "market",
          hours: "11:00-16:00 20:00-23:30",
          description: "Watch the cooks plate tortilla wedges and saffron rice from a stool at the market counter."},
        {id: "plaza-oven", name: "Plaza Oven", category: "Restaurants", kind: "Neighbourhood grill",
          east: -1800, north: 2400, rating: 4.7, reviews: 112, price: "€€", image: "hilltop",
          hours: "13:00-16:30 20:30-24:00",
          description: "Roasted peppers, crusty bread and clay dishes of beans arrive hot from the kitchen."},
        {id: "verbena-cafe", name: "Verbena Café", category: "Restaurants", kind: "Neighbourhood café",
          east: 0, north: 7800, rating: 4.5, reviews: 82, price: "€", image: "cedar",
          hours: "08:00-20:00",
          description: "Order toast with tomato and take a window seat overlooking a quiet side street."},
        {id: "cupola-lookout", name: "Cupola Lookout", category: "Attractions", kind: "Rooftop viewpoint",
          east: 600, north: 800, rating: 4.9, reviews: 167, price: "€", image: "madrid",
          hours: "10:00-21:00",
          description: "Follow the roofline from carved stone façades to the domes along Gran Vía."},
        {id: "laurel-walk", name: "Laurel Walk", category: "Attractions", kind: "City garden",
          east: 0, north: 2200, rating: 4.6, reviews: 92, price: "Free", image: "garden",
          hours: "00:00-24:00",
          description: "Laurels shade a short walk between a drinking fountain and a row of stone benches."},
        {id: "casa-del-hilo", name: "Casa del Hilo", category: "Stays", kind: "Townhouse hotel",
          east: -900, north: 0, rating: 4.8, reviews: 133, price: "€€€", image: "hotel",
          hours: "00:00-24:00",
          description: "A former tailor's townhouse has a reading room and tall windows above the street."},
        {id: "patio-luz", name: "Patio Luz", category: "Stays", kind: "Courtyard guesthouse",
          east: 3000, north: 4000, rating: 4.5, reviews: 78, price: "€€", image: "patio",
          hours: "07:00-23:00",
          description: "Breakfast tables line a bright interior patio with climbing vines and painted shutters."}
      ]},
    {id: "mannheim", name: "Mannheim", country: "Germany", region: "Baden-Württemberg",
      aliases: [], origin: "Water Tower", lat: 49.48361, lon: 8.47556, hero: null,
      places: [
        {id: "quadrat-kitchen", name: "Quadrat Kitchen", category: "Restaurants", kind: "Seasonal lunch kitchen",
          east: 300, north: 400, rating: 4.7, reviews: 156, price: "€€", image: "olive",
          hours: "11:30-14:30 17:30-22:00",
          description: "A short daily menu, a counter facing the street and a lunch plate that is ready in ten minutes."},
        {id: "planken-counter", name: "Planken Counter", category: "Restaurants", kind: "Sandwich and soup counter",
          east: -450, north: 600, rating: 4.5, reviews: 98, price: "€", image: "market",
          hours: "10:30-15:00",
          description: "Fresh bread, two soups and a standing counter for anyone with a short break."},
        {id: "neckar-table", name: "Neckar Table", category: "Restaurants", kind: "Riverside bistro",
          east: 576, north: 768, rating: 4.8, reviews: 210, price: "€€", image: "cedar",
          hours: "12:00-22:00",
          description: "Fish and potatoes with a bright terrace towards the water, a quarter of an hour from the square."},
        {id: "ring-kitchen", name: "Ring Kitchen", category: "Restaurants", kind: "Noodle and rice bar",
          east: -600, north: -800, rating: 4.6, reviews: 127, price: "€", image: "hilltop",
          hours: "11:00-21:00",
          description: "Steaming bowls, quick service and a long shared table for a busy lunch."},
        {id: "harbour-grill", name: "Harbour Grill", category: "Restaurants", kind: "Grill house",
          east: 0, north: -3000, rating: 4.9, reviews: 64, price: "€€€", image: "hilltop",
          hours: "17:00-23:00",
          description: "Charcoal-grilled vegetables and fish in a converted warehouse by the harbour."},
        {id: "fountain-walk", name: "Fountain Walk", category: "Attractions", kind: "Square with fountains",
          east: 120, north: 160, rating: 4.4, reviews: 301, price: "Free", image: "garden",
          hours: "00:00-24:00",
          description: "A short walk past water jets and benches, good for a breather between appointments."},
        {id: "palace-garden", name: "Palace Garden", category: "Attractions", kind: "Formal garden",
          east: -900, north: 1200, rating: 4.7, reviews: 188, price: "Free", image: "garden",
          hours: "06:00-21:00",
          description: "Clipped hedges, gravel paths and long views down the central avenue."},
        {id: "river-promenade", name: "River Promenade", category: "Attractions", kind: "Riverside walk",
          east: 1800, north: 2400, rating: 4.8, reviews: 242, price: "Free", image: "mosaic",
          hours: "00:00-24:00",
          description: "A wide path along the water with benches, bike lanes and evening light."},
        {id: "observatory-roof", name: "Observatory Roof", category: "Attractions", kind: "Rooftop viewpoint",
          east: 2400, north: -3200, rating: 4.6, reviews: 77, price: "€", image: "gothic",
          hours: "10:00-20:00",
          description: "A rooftop terrace with a view over the street grid and the river bend."},
        {id: "hotel-quadrat", name: "Hotel Quadrat", category: "Stays", kind: "City hotel",
          east: 0, north: -1300, rating: 4.5, reviews: 134, price: "€€", image: "hotel",
          hours: "00:00-24:00",
          description: "Quiet rooms with desks, a light breakfast room and a lobby for meetings."},
        {id: "garden-guesthouse", name: "Garden Guesthouse", category: "Stays", kind: "Guesthouse",
          east: 1050, north: 1400, rating: 4.7, reviews: 89, price: "€€", image: "patio",
          hours: "07:00-22:00",
          description: "A small guesthouse with a shaded courtyard and a shared breakfast table."},
        {id: "campus-inn", name: "Campus Inn", category: "Stays", kind: "Budget hotel",
          east: 1200, north: -1600, rating: 4.3, reviews: 52, price: "€", image: "hotel",
          hours: "06:00-23:00",
          description: "Simple, clean rooms for students, visiting lecturers and short trips."}
      ]}
  ];

  function resolveCity(input) {
    const query = input.toLowerCase().replace(/[\s,]+/g, " ").trim();
    return cities.find(city => [city.name, ...city.aliases].some(name =>
      query === name.toLowerCase() || query === (name + " " + city.country).toLowerCase()
    ));
  }

  function distance(place) {
    return Math.hypot(place.east, place.north);
  }
  /* Price levels from cheapest to dearest, and the sort orders with fixed tie-breaks. */
  const priceRank = {"Free": 0, "€": 1, "€€": 2, "€€€": 3};
  const sorters = {
    rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews || a.name.localeCompare(b.name),
    nearest: (a, b) => distance(a) - distance(b) || b.rating - a.rating || b.reviews - a.reviews || a.name.localeCompare(b.name),
    price: (a, b) => priceRank[a.price] - priceRank[b.price] || sorters.rating(a, b),
    reviews: (a, b) => b.reviews - a.reviews || b.rating - a.rating || a.name.localeCompare(b.name)
  };
  function search({category = "All places", radius = 10, rating = 0, minutes, leave, openOnly, sort = "rating", maxPrice}, catalog = places) {
    return catalog.filter(place =>
      (category === "All places" || place.category === category) &&
      distance(place) <= radius * 1000 && place.rating >= rating &&
      (minutes == null || walkingMinutes(place) <= minutes) &&
      (maxPrice == null || priceRank[place.price] <= maxPrice) &&
      (leave == null || !openOnly || isOpenOnArrival(placeStatus(place, leave)))
    ).sort(sorters[sort] || sorters.rating).slice(0, 10);
  }
  /* Opening hours are written as "11:30-14:30 18:00-22:30": 24:00 is midnight and "18:00-02:00" runs past midnight.
     Minutes since midnight; an interval that runs past midnight has an end above 1440. */
  function parseHours(text) {
    return text.trim().split(/\s+/).map(part => {
      const [from, to] = part.split("-").map(clock => {
        const [hours, minutes] = clock.split(":").map(Number);
        return hours * 60 + minutes;
      });
      return [from, to > from ? to : to + 1440];
    });
  }
  function formatClock(minutes) {
    if (minutes === 1440) return "24:00";
    const day = ((minutes % 1440) + 1440) % 1440;
    return String(Math.floor(day / 60)).padStart(2, "0") + ":" + String(day % 60).padStart(2, "0");
  }
  function formatHours(text) {
    const intervals = parseHours(text);
    if (intervals.length === 1 && intervals[0][1] - intervals[0][0] >= 1440) return "Open all day";
    return intervals.map(([from, to]) => `${formatClock(from)}–${formatClock(to)}`).join(", ");
  }
  /* Status of a place when the traveller arrives: leaving time plus walking time. A place is open in the minute it
     opens and closed in the minute it closes. "closing" means open with less than 30 minutes left. */
  function placeStatus(place, leave) {
    const arrival = (leave + walkingMinutes(place)) % 1440;
    const intervals = parseHours(place.hours);
    for (const [from, to] of intervals) {
      if (to - from >= 1440) return {state: "open", arrival, allDay: true};
      for (const at of [arrival, arrival + 1440]) {
        if (at >= from && at < to) return {state: to - at >= 30 ? "open" : "closing", arrival, until: to};
      }
    }
    const starts = intervals.map(([from]) => from).sort((a, b) => a - b);
    const later = starts.find(from => from > arrival);
    return later === undefined ? {state: "closed", arrival, opensAt: starts[0]} : {state: "later", arrival, opensAt: later};
  }
  function isOpenOnArrival(status) {
    return status.state === "open" || status.state === "closing";
  }
  function formatStatus(status) {
    const head = `Arrive ${formatClock(status.arrival)}`;
    if (status.state === "open") return status.allDay ? `${head} · open all day` : `${head} · open until ${formatClock(status.until)}`;
    if (status.state === "closing") return `${head} · closes ${formatClock(status.until)}`;
    if (status.state === "later") return `${head} · opens ${formatClock(status.opensAt)}`;
    return `${head} · opens tomorrow ${formatClock(status.opensAt)}`;
  }

  /* Comparison: the best value per row and a pick. The pick has the highest total of points over walking time,
     rating and price (one point per other place it beats, half a point per tie). With a time to leave only places
     that are open on arrival are considered, unless none is. Ties go to rating, then distance, then name. */
  function compareVerdict(picks, leave) {
    const bestIds = (value, direction) => {
      const values = picks.map(value);
      if (values.every(candidate => candidate === values[0])) return [];
      const target = direction === "low" ? Math.min(...values) : Math.max(...values);
      return picks.filter((_, i) => values[i] === target).map(place => place.id);
    };
    const best = {
      distance: bestIds(distance, "low"),
      walking: bestIds(walkingMinutes, "low"),
      rating: bestIds(place => place.rating, "high"),
      reviews: bestIds(place => place.reviews, "high"),
      price: bestIds(place => priceRank[place.price], "low")
    };
    let candidates = picks;
    let note = "";
    let leftOut = false;
    if (leave != null) {
      const open = picks.filter(place => isOpenOnArrival(placeStatus(place, leave)));
      if (open.length) { candidates = open; leftOut = open.length < picks.length; }
      else note = "None of these places is open on arrival.";
    }
    const criteria = [
      {value: walkingMinutes, direction: "low", reason: place => `shortest walk (${walkingMinutes(place)} min)`},
      {value: place => place.rating, direction: "high", reason: place => `best rated (${place.rating.toFixed(1)})`},
      {value: place => priceRank[place.price], direction: "low", reason: place => place.price === "Free" ? "free" : `lowest price (${place.price})`}
    ];
    const points = place => criteria.reduce((sum, {value, direction}) => sum + candidates.reduce((total, other) => {
      if (other === place) return total;
      const mine = value(place);
      const theirs = value(other);
      return total + (mine === theirs ? 0.5 : (direction === "low" ? mine < theirs : mine > theirs) ? 1 : 0);
    }, 0), 0);
    const chosen = candidates.slice().sort((a, b) => points(b) - points(a) || b.rating - a.rating ||
      distance(a) - distance(b) || a.name.localeCompare(b.name))[0];
    let reasons = [];
    if (candidates.length === 1 && picks.length > 1) {
      reasons = ["the only place open on arrival"];
    } else {
      for (const {value, direction, reason} of criteria) {
        const values = candidates.map(value);
        const target = direction === "low" ? Math.min(...values) : Math.max(...values);
        if (value(chosen) === target && values.filter(candidate => candidate === target).length === 1) reasons.push(reason(chosen));
      }
      if (leftOut) reasons.push("open on arrival");
      if (!reasons.length) reasons = ["a close call, decided by rating and distance"];
    }
    return {best, pick: chosen, reasons, note};
  }
  function formatVerdict(verdict) {
    return `Our pick: ${verdict.pick.name} — ${verdict.reasons.join(", ")}${verdict.note ? ". " + verdict.note : ""}`;
  }

  /* Position of a place: the origin of the guide moved by the east and north offsets (spherical earth, five decimals). */
  function placePosition(city, place) {
    const earthRadius = 6371008.8;
    const degrees = radians => radians * 180 / Math.PI;
    const round = value => Math.round(value * 1e5) / 1e5;
    return {
      lat: round(city.lat + degrees(place.north / earthRadius)),
      lon: round(city.lon + degrees(place.east / (earthRadius * Math.cos(city.lat * Math.PI / 180))))
    };
  }
  /* The maps app that fits the device: Apple Maps on iPhone and iPad, the chosen maps app on Android, Google Maps
     in the browser everywhere else. An iPad that reports itself as a Mac has touch points. */
  function detectPlatform(userAgent = "", touchPoints = 0) {
    if (/Android/i.test(userAgent)) return "android";
    if (/iPhone|iPad|iPod/.test(userAgent)) return "ios";
    if (/Macintosh/.test(userAgent) && touchPoints > 1) return "ios";
    return "web";
  }
  function mapsUrl(platform, {lat, lon}, name) {
    const label = encodeURIComponent(name);
    if (platform === "ios") return `https://maps.apple.com/?ll=${lat},${lon}&q=${label}`;
    if (platform === "android") return `geo:${lat},${lon}?q=${lat},${lon}(${label})`;
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  }
  function mapsLabel(platform) {
    return platform === "ios" ? "Open in Apple Maps" : platform === "android" ? "Open in Maps" : "Open in Google Maps";
  }

  /* Shortlist: at most seven places per guide (the number of items a person keeps in mind), in saving order. */
  const shortlistLimit = 7;
  function addSaved(list, id, limit = shortlistLimit) {
    if (list.includes(id)) return {list, added: false, full: false};
    if (list.length >= limit) return {list, added: false, full: true};
    return {list: [...list, id], added: true, full: false};
  }
  function removeSaved(list, id) {
    return list.filter(item => item !== id);
  }
  /* Undo: a removed place returns to its old position if there is still room. */
  function restoreSaved(list, id, index, limit = shortlistLimit) {
    if (list.includes(id) || list.length >= limit) return list;
    const restored = list.slice();
    restored.splice(Math.min(index, restored.length), 0, id);
    return restored;
  }
  /* Reads the stored shortlist and ignores anything that is damaged, unknown or too long. */
  function parseSaved(text, guides) {
    let data = null;
    try { data = JSON.parse(text); } catch (error) { data = null; }
    const usable = data !== null && typeof data === "object" && !Array.isArray(data);
    return Object.fromEntries(guides.map(guide => {
      const known = new Set(guide.places.map(place => place.id));
      const ids = [];
      for (const id of usable && Array.isArray(data[guide.id]) ? data[guide.id] : []) {
        if (typeof id === "string" && known.has(id) && !ids.includes(id) && ids.length < shortlistLimit) ids.push(id);
      }
      return [guide.id, ids];
    }));
  }

  /* Chips for the active filters: one per filter that is not at its default, in a fixed order. */
  function describeFilters({category = "All places", radius = 10, rating = 0, minutes, leave, maxPrice} = {}) {
    const chips = [];
    if (category !== "All places") chips.push({key: "category", label: category});
    if (radius !== 10) chips.push({key: "radius", label: `Within ${radius} km`});
    if (rating > 0) chips.push({key: "rating", label: `${rating.toFixed(1)}+ stars`});
    if (minutes) chips.push({key: "minutes", label: `Up to ${minutes} min`});
    if (leave != null) chips.push({key: "leave", label: `Leaving ${formatClock(leave)}`});
    if (maxPrice != null && maxPrice < 3) chips.push({key: "price", label: ["Free only", "Up to €", "Up to €€"][maxPrice]});
    return chips;
  }
  /* The filters behind "More filters": distance, minimum rating and price. */
  function hiddenFilterCount({radius = 10, rating = 0, maxPrice} = {}) {
    return Number(radius !== 10) + Number(rating > 0) + Number(maxPrice != null && maxPrice < 3);
  }

  /* Estimated walking time: straight-line distance x 1.3 (detour) at 5 km/h = metres x 39 / 2500 minutes. */
  function walkingMinutes(place) {
    return Math.round(distance(place) * 39 / 2500);
  }
  function formatWalk(minutes) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (!hours) return `${rest} min`;
    return rest ? `${hours} h ${rest} min` : `${hours} h`;
  }
  function formatDistance(place) {
    const metres = distance(place);
    return metres < 1000 ? metres.toLocaleString("en-GB") + " m" :
      (metres / 1000).toLocaleString("en-GB", {maximumFractionDigits: 3}) + " km";
  }
  return {cities, resolveCity, places, distance, search, formatDistance, walkingMinutes, formatWalk,
    parseHours, formatClock, formatHours, placeStatus, formatStatus, compareVerdict, formatVerdict,
    placePosition, detectPlatform, mapsUrl, mapsLabel,
    shortlistLimit, addSaved, removeSaved, restoreSaved, parseSaved,
    describeFilters, hiddenFilterCount};
})();
if (typeof module !== "undefined" && module.exports) module.exports = TripRadar;
