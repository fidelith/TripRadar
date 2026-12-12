/* Fictional east/north offsets in metres, relative to each guide's named origin. */
const TripRadar = (() => {
  const places = [
    {id: "olive", name: "Olive Table", category: "Restaurants", kind: "Mediterranean bistro",
      east: -9999, north: 0, rating: 4.8, reviews: 184, price: "€€", image: "olive",
      description: "A leafy terrace, a small seasonal menu and long lunches built around vegetables, olive oil and fresh bread."},
    {id: "market", name: "Market Kitchen", category: "Restaurants", kind: "Market tapas",
      east: 6000, north: 8000, rating: 4.6, reviews: 267, price: "€€", image: "market",
      description: "Pull up a stool at the market counter for grilled peppers, pan con tomate and a changing selection of small plates."},
    {id: "cedar", name: "Cedar Cafe", category: "Restaurants", kind: "Neighbourhood café",
      east: 0, north: 10001, rating: 4.5, reviews: 93, price: "€", image: "cedar",
      description: "A quiet café with a tiled counter, fresh pastries and a few tables for a slow breakfast."},
    {id: "hilltop", name: "Hilltop Grill", category: "Restaurants", kind: "Hillside grill",
      east: -10800, north: 14400, rating: 4.7, reviews: 121, price: "€€€", image: "hilltop",
      description: "An open-air grill above the city with charcoal-roasted vegetables and a shaded terrace overlooking the hills."},
    {id: "mosaic", name: "Mosaic Terrace", category: "Attractions", kind: "Scenic viewpoint",
      east: 2400, north: 3200, rating: 4.9, reviews: 326, price: "€", image: "mosaic",
      description: "Curved mosaic benches frame a broad view across terracotta rooftops. The terrace is a good stop for an unhurried afternoon."},
    {id: "arcade", name: "Gothic Passage", category: "Attractions", kind: "Historic architecture",
      east: 0, north: -850, rating: 4.7, reviews: 212, price: "Free", image: "gothic",
      description: "Follow a narrow stone passage beneath a carved bridge. Small architectural details reward a slower walk."},
    {id: "garden", name: "Fountain Gardens", category: "Attractions", kind: "City garden",
      east: 1800, north: 0, rating: 4.4, reviews: 109, price: "Free", image: "garden",
      description: "A tree-lined garden with shady benches, gravel paths and a fountain at the end of the main walk."},
    {id: "linen", name: "Casa Lino", category: "Stays", kind: "Design hotel",
      east: -1200, north: 0, rating: 4.8, reviews: 148, price: "€€€", image: "hotel",
      description: "A small design hotel with warm timber, linen bedding and a quiet reading corner in each room."},
    {id: "patio", name: "Patio Azul", category: "Stays", kind: "Courtyard guesthouse",
      east: 0, north: 6000, rating: 4.5, reviews: 86, price: "€€", image: "patio",
      description: "Blue shutters open onto a plant-filled courtyard at this intimate guesthouse with a shared breakfast table."}
  ];
  const cities = [
    {id: "barcelona", name: "Barcelona", country: "Spain", region: "Catalonia",
      aliases: [], origin: "Plaça de Catalunya", hero: "barcelona", places},
    {id: "lisbon", name: "Lisbon", country: "Portugal", region: "",
      aliases: ["Lisboa"], origin: "Rossio Square", hero: "lisbon",
      places: [
        {id: "tile-table", name: "Tile Table", category: "Restaurants", kind: "Portuguese lunch counter",
          east: 720, north: 960, rating: 4.8, reviews: 182, price: "€€", image: "market",
          description: "Grilled sardines and lemon potatoes come straight from the stove to a blue-tiled lunch counter."},
        {id: "quay-kitchen", name: "Quay Kitchen", category: "Restaurants", kind: "Riverside bistro",
          east: 3000, north: -4000, rating: 4.6, reviews: 97, price: "€€", image: "olive",
          description: "Take a terrace seat for a bowl of seafood rice with coriander and a view of the water."},
        {id: "almond-window", name: "Almond Window", category: "Restaurants", kind: "Neighbourhood bakery",
          east: -5001, north: 0, rating: 4.9, reviews: 63, price: "€", image: "cedar",
          description: "An almond tart and a short coffee are the house pairing at this small bakery."},
        {id: "ridge-terrace", name: "Ridge Terrace", category: "Attractions", kind: "Hilltop lookout",
          east: 900, north: 1200, rating: 4.8, reviews: 211, price: "Free", image: "lisbon",
          description: "Terracotta rooftops lead the eye down to the Tagus from a long stone bench."},
        {id: "citrus-court", name: "Citrus Court", category: "Attractions", kind: "Courtyard garden",
          east: -1800, north: 0, rating: 4.5, reviews: 74, price: "Free", image: "garden",
          description: "A gravel path winds past orange trees and a low fountain in a sheltered courtyard."},
        {id: "azul-rooms", name: "Azul Rooms", category: "Stays", kind: "Townhouse guesthouse",
          east: 0, north: 850, rating: 4.7, reviews: 105, price: "€€", image: "patio",
          description: "Shuttered rooms open onto a courtyard where breakfast is served under a fig tree."},
        {id: "loft-do-sol", name: "Loft do Sol", category: "Stays", kind: "Small design hotel",
          east: 2400, north: 3200, rating: 4.6, reviews: 89, price: "€€€", image: "hotel",
          description: "Light timber, linen curtains and deep window seats fill the upper floor of a hillside house."}
      ]},
    {id: "madrid", name: "Madrid", country: "Spain", region: "",
      aliases: [], origin: "Puerta del Sol", hero: "madrid",
      places: [
        {id: "saffron-counter", name: "Saffron Counter", category: "Restaurants", kind: "Market tapas",
          east: 510, north: 680, rating: 4.8, reviews: 246, price: "€€", image: "market",
          description: "Watch the cooks plate tortilla wedges and saffron rice from a stool at the market counter."},
        {id: "plaza-oven", name: "Plaza Oven", category: "Restaurants", kind: "Neighbourhood grill",
          east: -1800, north: 2400, rating: 4.7, reviews: 112, price: "€€", image: "hilltop",
          description: "Roasted peppers, crusty bread and clay dishes of beans arrive hot from the kitchen."},
        {id: "verbena-cafe", name: "Verbena Café", category: "Restaurants", kind: "Neighbourhood café",
          east: 0, north: 7800, rating: 4.5, reviews: 82, price: "€", image: "cedar",
          description: "Order toast with tomato and take a window seat overlooking a quiet side street."},
        {id: "cupola-lookout", name: "Cupola Lookout", category: "Attractions", kind: "Rooftop viewpoint",
          east: 600, north: 800, rating: 4.9, reviews: 167, price: "€", image: "madrid",
          description: "Follow the roofline from carved stone façades to the domes along Gran Vía."},
        {id: "laurel-walk", name: "Laurel Walk", category: "Attractions", kind: "City garden",
          east: 0, north: 2200, rating: 4.6, reviews: 92, price: "Free", image: "garden",
          description: "Laurels shade a short walk between a drinking fountain and a row of stone benches."},
        {id: "casa-del-hilo", name: "Casa del Hilo", category: "Stays", kind: "Townhouse hotel",
          east: -900, north: 0, rating: 4.8, reviews: 133, price: "€€€", image: "hotel",
          description: "A former tailor's townhouse has a reading room and tall windows above the street."},
        {id: "patio-luz", name: "Patio Luz", category: "Stays", kind: "Courtyard guesthouse",
          east: 3000, north: 4000, rating: 4.5, reviews: 78, price: "€€", image: "patio",
          description: "Breakfast tables line a bright interior patio with climbing vines and painted shutters."}
      ]},
    {id: "mannheim", name: "Mannheim", country: "Germany", region: "Baden-Württemberg",
      aliases: [], origin: "Water Tower", hero: null, map: "mannheim",
      places: [
        {id: "quadrat-kitchen", name: "Quadrat Kitchen", category: "Restaurants", kind: "Seasonal lunch kitchen",
          east: 300, north: 400, rating: 4.7, reviews: 156, price: "€€", image: "olive",
          description: "A short daily menu, a counter facing the street and a lunch plate that is ready in ten minutes."},
        {id: "planken-counter", name: "Planken Counter", category: "Restaurants", kind: "Sandwich and soup counter",
          east: -450, north: 600, rating: 4.5, reviews: 98, price: "€", image: "market",
          description: "Fresh bread, two soups and a standing counter for anyone with a short break."},
        {id: "neckar-table", name: "Neckar Table", category: "Restaurants", kind: "Riverside bistro",
          east: 576, north: 768, rating: 4.8, reviews: 210, price: "€€", image: "cedar",
          description: "Fish and potatoes with a bright terrace towards the water, a quarter of an hour from the square."},
        {id: "ring-kitchen", name: "Ring Kitchen", category: "Restaurants", kind: "Noodle and rice bar",
          east: -600, north: -800, rating: 4.6, reviews: 127, price: "€", image: "hilltop",
          description: "Steaming bowls, quick service and a long shared table for a busy lunch."},
        {id: "harbour-grill", name: "Harbour Grill", category: "Restaurants", kind: "Grill house",
          east: 0, north: -3000, rating: 4.9, reviews: 64, price: "€€€", image: "hilltop",
          description: "Charcoal-grilled vegetables and fish in a converted warehouse by the harbour."},
        {id: "fountain-walk", name: "Fountain Walk", category: "Attractions", kind: "Square with fountains",
          east: 120, north: 160, rating: 4.4, reviews: 301, price: "Free", image: "garden",
          description: "A short walk past water jets and benches, good for a breather between appointments."},
        {id: "palace-garden", name: "Palace Garden", category: "Attractions", kind: "Formal garden",
          east: -900, north: 1200, rating: 4.7, reviews: 188, price: "Free", image: "garden",
          description: "Clipped hedges, gravel paths and long views down the central avenue."},
        {id: "river-promenade", name: "River Promenade", category: "Attractions", kind: "Riverside walk",
          east: 1800, north: 2400, rating: 4.8, reviews: 242, price: "Free", image: "mosaic",
          description: "A wide path along the water with benches, bike lanes and evening light."},
        {id: "observatory-roof", name: "Observatory Roof", category: "Attractions", kind: "Rooftop viewpoint",
          east: 2400, north: -3200, rating: 4.6, reviews: 77, price: "€", image: "gothic",
          description: "A rooftop terrace with a view over the street grid and the river bend."},
        {id: "hotel-quadrat", name: "Hotel Quadrat", category: "Stays", kind: "City hotel",
          east: 0, north: -1300, rating: 4.5, reviews: 134, price: "€€", image: "hotel",
          description: "Quiet rooms with desks, a light breakfast room and a lobby for meetings."},
        {id: "garden-guesthouse", name: "Garden Guesthouse", category: "Stays", kind: "Guesthouse",
          east: 1050, north: 1400, rating: 4.7, reviews: 89, price: "€€", image: "patio",
          description: "A small guesthouse with a shaded courtyard and a shared breakfast table."},
        {id: "campus-inn", name: "Campus Inn", category: "Stays", kind: "Budget hotel",
          east: 1200, north: -1600, rating: 4.3, reviews: 52, price: "€", image: "hotel",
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
  function search({category = "All places", radius = 10, rating = 0, minutes}, catalog = places) {
    return catalog.filter(place =>
      (category === "All places" || place.category === category) &&
      distance(place) <= radius * 1000 && place.rating >= rating &&
      (minutes == null || walkingMinutes(place) <= minutes)
    ).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews || a.name.localeCompare(b.name)).slice(0, 10);
  }
  /* Estimated walking time: straight-line distance x 1.3 (detour) at 5 km/h = metres x 39 / 2500 minutes. */
  function walkingMinutes(place) {
    return Math.round(distance(place) * 39 / 2500);
  }
  /* Metres from the origin that match a number of walking minutes, the inverse of walkingMinutes. */
  function metresForMinutes(minutes) {
    return minutes * 2500 / 39;
  }
  function formatWalk(minutes) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (!hours) return `${rest} min`;
    return rest ? `${hours} h ${rest} min` : `${hours} h`;
  }
  /* Radar: rings in minutes (at most four) and a marker per place. A marker lies in the direction of the
     place at a radius that matches the displayed walking time, so a "15 min" place sits on the 15 min ring. */
  const radarSteps = [1, 2, 5, 10, 15, 30, 60, 120, 240, 480, 960];
  function radarScale(maxMinutes) {
    const max = Math.max(1, Math.ceil(maxMinutes));
    const step = radarSteps.find(candidate => Math.ceil(max / candidate) <= 4) || radarSteps[radarSteps.length - 1];
    const rings = Array.from({length: Math.ceil(max / step)}, (_, i) => step * (i + 1));
    return {step, outer: rings[rings.length - 1], rings};
  }
  function radarPoint(place, outer) {
    const metres = distance(place);
    if (!metres) return {x: 0, y: 0};
    const radius = walkingMinutes(place) / outer;
    return {x: radius * place.east / metres, y: -radius * place.north / metres};
  }
  function formatDistance(place) {
    const metres = distance(place);
    return metres < 1000 ? metres.toLocaleString("en-GB") + " m" :
      (metres / 1000).toLocaleString("en-GB", {maximumFractionDigits: 3}) + " km";
  }
  return {cities, resolveCity, places, distance, search, formatDistance, walkingMinutes, metresForMinutes, formatWalk, radarScale, radarPoint};
})();
if (typeof module !== "undefined" && module.exports) module.exports = TripRadar;
