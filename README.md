# TripRadar

An offline city guide for the Barcelona prototype in the two TripRadar project briefs.

## Run locally

Clone the repository or extract the entire project ZIP. Open **index.html** in the project folder using a modern browser such as Chrome, Edge, Firefox or Safari. Keep the files and the `assets` directory together. All application code, images and sample data are bundled. The app works offline without installation, an account or an API key.

For a localhost address, open a terminal inside the folder and run:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000>. Press Ctrl+C in the terminal to stop the server.

## Try the assignment

1. Search for **Barcelona** in the top bar. The starting point is Plaça de Catalunya.
2. Select **Restaurants**, choose **10 km** and leave **Minimum rating** on **Any rating**.
3. The two results are **Olive Table** at **9,999 m** and **Market Kitchen** at **10,000 m**. Open **Details** for Market Kitchen to finish the lunch task.
4. To compare, select **Compare** on two or three cards, then **Compare places**. Open a place’s details and select **Choose this place** to record your choice.

Increasing the restaurant radius to 20 km also shows **Cedar Cafe** at **10,001 m** and **Hilltop Grill** at **18,000 m**. Attractions and stays have a separate set of sample places. The rating filter is inclusive. Results are ranked by rating, then review count, with a maximum of ten. Comparison selections stay available as you adjust filters. Reload the page for a fresh session.

## 7 December checkpoint

The [checkpoint handout (PDF)](docs/TripRadar-Checkpoint.pdf) and the [editable submission](docs/checkpoint.md) contain the focused prompt, run instructions, test evidence, review comment and individual reflection.

On 3 December 2026, Chrome showed only Olive Table and Market Kitchen at 10 km. Both appeared once. The first browser run exposed a comparison bar that blocked the second selection. After the bar was moved above the results, all three Robot Framework tests passed, including 100 exact result lists out of 100. The three Node.js checks also passed. [Review comment](https://github.com/fidelith/TripRadar/issues/1#issuecomment-7382199743) · [Passing browser run](https://github.com/fidelith/TripRadar/actions/runs/47131591376)

## Data and source files

Barcelona is the only supported city in this version. Places, ratings, reviews, prices and positions are fictional, and the bundled images are AI-generated illustrations of the sample locations.

| File | Purpose |
| --- | --- |
| `index.html` and `style.css` | Page layout, controls and responsive design |
| `app.js` | City search, cards, comparison and detail views |
| `places.js` | Demo catalogue, distance, filters and ranking |
| `assets/` | Offline destination and place imagery |
| `tests/` | Fixed expected results, search checks and Robot Framework browser tests |

The sample positions use east and north offsets in metres from the square. Their radial length is the straight-line distance. Filtering compares this unrounded distance to the selected radius, including equality. Distance formatting happens afterwards.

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

The brief’s 30-second usability target requires three first-time participants. Reload between attempts, ask each person to find lunch within 10 km of central Barcelona, and time them until the first restaurant detail appears. Record the filters, restaurant, time and hints. The target is two of three completing the task unaided within 30 seconds.
