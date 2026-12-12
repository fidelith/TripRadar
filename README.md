# TripRadar

An offline city guide to fictional restaurants, attractions and stays in Barcelona, Lisbon and Madrid. Barcelona opens by default for the original checkpoint.

## Run locally

Clone the repository or extract the entire project ZIP. Open **index.html** in the project folder using a modern browser such as Chrome, Edge, Firefox or Safari. Keep the files and the `assets` directory together. All application code, images and sample data are bundled. The app works offline without installation, an account or an API key.

For a localhost address, open a terminal inside the folder and run:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000>. Press Ctrl+C in the terminal to stop the server.

## Explore a city

Type a city into the search field or select a suggestion, then submit the search. Names accept an optional country. Searching for an unsupported city offers all available guides.

| Guide | Distance origin | Try at 5 km with Restaurants and Any rating |
| --- | --- | --- |
| Barcelona, Spain | Plaça de Catalunya | Increase to 10 km for the lunch task below |
| Lisbon (also Lisboa), Portugal | Rossio Square | Tile Table and Quay Kitchen |
| Madrid, Spain | Puerta del Sol | Saffron Counter and Plaza Oven |

Each new guide has three restaurants, two attractions and two stays. All distances are straight-line distances from the guide's origin. Switching cities keeps your filters and clears the previous city's comparison and choice.

## Try the Barcelona assignment

1. Search for **Barcelona** in the top bar. The starting point is Plaça de Catalunya.
2. Select **Restaurants**, choose **10 km** and leave **Minimum rating** on **Any rating**.
3. The two results are **Olive Table** at **9,999 m** and **Market Kitchen** at **10,000 m**. Open **Details** for Market Kitchen to finish the lunch task.
4. To compare, select **Compare** on two or three cards, then **Compare places**. Open a place’s details and select **Choose this place** to record your choice.

Increasing the restaurant radius to 20 km also shows **Cedar Cafe** at **10,001 m** and **Hilltop Grill** at **18,000 m**. Attractions and stays have a separate set of sample places. The rating filter is inclusive. Results are ranked by rating, then review count, with a maximum of ten. Comparison selections stay available as you adjust filters. Reload the page for a fresh session.

## Data and source files

Places, ratings, reviews, prices and positions are fictional. The bundled images are AI-generated illustrations. Some sample places share an illustration across guides.

| File | Purpose |
| --- | --- |
| `index.html` and `style.css` | Page layout, controls and responsive design |
| `app.js` | City search, cards, comparison and detail views |
| `places.js` | Demo catalogue, distance, filters and ranking |
| `assets/` | Offline destination and place imagery |
| `tests/` | Fixed expected results, search checks and Robot Framework browser tests |

To add a guide, append an entry to `cities` in `places.js` with a stable ID, display name, country, optional region, aliases, named origin, hero image stem and place list. Follow Lisbon's place fields and use unique place IDs within the guide. The hero and each place's image stem resolve to `assets/<stem>.jpg`. The city picker and recovery buttons use the same catalog.

Set east and north offsets in metres from the city origin. Filtering compares their unrounded radial distance with the selected radius, including equality. Add independently calculated expected names and distances in the Node checks and exercise the new guide from the city field in the browser suite.

## Optional tests

With Node.js 18 or newer, run the dependency-free search checks from the app folder:

```sh
node tests/search.test.cjs
```

For the browser acceptance suite, install Python, Chrome and the two optional test packages. Selenium may need internet access the first time it obtains a matching browser driver.

```sh
python -m pip install robotframework robotframework-seleniumlibrary
python -m robot --outputdir test-results tests/acceptance.robot
```

The browser suite checks the two boundary cards, comparison and selection, and 100 predefined searches against independent expected result lists. It requires at least 99 exact matches and rejects any card outside the expected set. For an already running local server, add `--variable APP_URL:http://127.0.0.1:8000/` before the suite filename.

## AC-02 usability test

**Result: PASS (3 of 3).** On 12 December 2026, three first-time users outside the project team opened a qualifying restaurant’s details unaided within 30 seconds (7.89 s to 9.45 s) on revision `e196413`. [Read the manual test record and its limits](tests/AC-02-usability.md).

The target is at least two of three first-time participants opening a qualifying restaurant’s details unaided within 30 seconds. Reload between attempts, ask each person to find lunch within 10 km of central Barcelona, and time them until the first restaurant detail appears. Record the revision, filters, restaurant, time and hints. Earlier team timings were preliminary and are not part of this result.
