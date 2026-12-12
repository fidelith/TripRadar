# Map data notice

`mannheim.js` contains map data from OpenStreetMap: streets, railways, parks, water areas and rivers around the Water Tower in Mannheim (49.48361 N, 8.47556 E), projected to metres and simplified.

© OpenStreetMap contributors. The data are available under the Open Database License (ODbL) 1.0, https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. The file is a derived database and stays available under the ODbL. The application shows the attribution next to every map.

## Rebuild

The export itself (about 13 MB) is not part of the repository. Run this query on https://overpass-turbo.eu, export the raw data as JSON and build the map:

```text
[out:json][timeout:90];
(
 way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|pedestrian|motorway_link|primary_link)$"](49.443,8.4135,49.5243,8.5375);
 way["waterway"~"^(river|canal)$"](49.443,8.4135,49.5243,8.5375);
 way["natural"="water"](49.443,8.4135,49.5243,8.5375);
 way["leisure"~"^(park|garden)$"](49.443,8.4135,49.5243,8.5375);
 way["railway"="rail"](49.443,8.4135,49.5243,8.5375);
);
out geom;
```

```sh
node tools/build-map.cjs --input export.json --out maps/mannheim.js --name mannheim --lat 49.48361 --lon 8.47556 --extent 5200
```

The build keeps ways inside 5.2 km of the origin, simplifies lines to 2 m and sorts them into six layers. The places in the guide are fictional. Only the map is real.
