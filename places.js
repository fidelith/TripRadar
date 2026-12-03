/* Fictional sample positions in a local equidistant plane centred on Plaça de Catalunya.
   The radial length from (0, 0) is the straight-line distance in metres. */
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
  function distance(place) {
    return Math.hypot(place.east, place.north);
  }
  function search({category = "All places", radius = 10, rating = 0}, catalog = places) {
    return catalog.filter(place =>
      (category === "All places" || place.category === category) &&
      distance(place) <= radius * 1000 && place.rating >= rating
    ).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews || a.name.localeCompare(b.name)).slice(0, 10);
  }
  function formatDistance(place) {
    const metres = distance(place);
    return metres < 1000 ? metres.toLocaleString("en-GB") + " m" :
      (metres / 1000).toLocaleString("en-GB", {maximumFractionDigits: 3}) + " km";
  }
  return {places, distance, search, formatDistance};
})();
if (typeof module !== "undefined" && module.exports) module.exports = TripRadar;
