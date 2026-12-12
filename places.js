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
  function search({category = "All places", radius = 10, rating = 0}, catalog = places) {
    return catalog.filter(place =>
      (category === "All places" || place.category === category) &&
      distance(place) <= radius * 1000 && place.rating >= rating
    ).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews || a.name.localeCompare(b.name)).slice(0, 10);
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
  return {cities, resolveCity, places, distance, search, formatDistance, walkingMinutes, formatWalk};
})();
if (typeof module !== "undefined" && module.exports) module.exports = TripRadar;
