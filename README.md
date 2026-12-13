# TripRadar

TripRadar is an offline prototype of a city guide. It answers one question: **where can I be, with what I have, in the time I have?** All places, ratings, hours and prices are fictional. Distances are shown as walking time, the opening hours are checked against the time of arrival and a comparison names a pick with its reasons.

## What the app does

- **Find places in 2,066 cities.** Four curated guides (Barcelona, Lisbon, Madrid and Mannheim) have hand-made places. Every other city of the city database gets a generated guide of 12 fictional places. The search bar suggests cities while you type.
- **Filter and sort.** Category, time on foot and the time to leave (with "open on arrival") are always shown. Distance, minimum rating and price sit behind "More filters". Every filter that is not at its default is a chip that removes itself. The places can be sorted by rating, distance, price or number of reviews.
- **Decide.** Compare two or three places (the best value in each row is marked, "Our pick" gives a reason), like places and open a place in the maps app of the device. The plus on a card adds it to the comparison.
- **Swipe, match and plan with friends.** Reels open at once with short videos of places, one city at a time, narrowed by range, minutes on foot, category and your taste. Guests can watch, compare and explore. A login (a simulated account) is needed to like, review, add friends and plan trips. A like counts for every trip with that city, a trip is a group of friends with cities, and its podium and trip board show what the group likes. A bell shows friend requests and changes on a podium.
- **Static files only.** The app works offline and over plain HTTP, needs no server and tracks nothing. Guests need no account, and the login of the social layer is simulated in the browser. A request leaves the page only when the traveller selects a map link or the link to GeoNames.

Status: a prototype for the course "Software Life Cycle". **The demo version for assessment is the tag `demo-final` on `main`** (requirements AC-01 to AC-37, Node.js and Robot checks in CI). The earlier demo version is the tag `demo-e196413` (AC-01 and AC-02), which stays unchanged. Every step has an issue, a criterion, tests and a pull request. From AC-17 on the steps were built first and the checks written afterwards, as `docs/AI-LOG.md` states.

## Run locally

Clone the repository or extract the entire project ZIP. Open **index.html** in the project folder using a current browser. Keep all files and the `assets` directory together. All application code, images and sample data are bundled. The app works offline without installation, an account or an API key.

For a localhost address, open a terminal inside the folder and run:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000>. Press Ctrl+C in the terminal to stop the server. To publish the app, upload `index.html`, `style.css`, `social.css`, `app.js`, `places.js`, `cities-data.js`, `guides.js`, `social.js`, `shell.js` and the folder `assets` (with `assets/reels`) to any web space. It does not need HTTPS.

**Browsers.** The app uses `<dialog>`, the Popover API (with a fallback) and the CSS selector `:has()`, so it needs a current browser version. It was developed and tested in **Chrome** only, on a wide and on a narrow window. It has not been tested in Safari or Firefox.

## Explore a city

Type a city into the search field and choose a suggestion with the mouse or with the arrow keys and Enter, or submit the text. Names accept an optional country, plain spellings and common other names ("paris fr", "koln", "Cologne", "Wien"). Suggestions are ranked: exact name first, then names that start with the text, then words and parts, and the four curated guides come first. Searching for an unknown city offers the curated guides.

| Guide | Distance origin | Places | Try |
| --- | --- | --- | --- |
| Barcelona, Spain (curated, opens by default) | Plaça de Catalunya | 9 | Restaurants within 10 km for the lunch task below |
| Lisbon (also Lisboa), Portugal (curated) | Rossio Square | 7 | Restaurants within 5 km: Tile Table and Quay Kitchen |
| Madrid, Spain (curated) | Puerta del Sol | 7 | Restaurants within 5 km: Saffron Counter and Plaza Oven |
| Mannheim, Germany (curated, no photo) | Water Tower | 12 | The 15 min budget on a walking scale |
| Any other city of the database (generated) | City centre | 12 | Search for "Paris", "Köln" or "Tokyo" |

All distances are straight-line distances from the guide's origin. Switching cities keeps your filters and clears the previous city's comparison. Likes are kept for every place of every guide.

## Try the Barcelona assignment

1. Search for **Barcelona** in the top bar. The starting point is Plaça de Catalunya.
2. Select **Restaurants** in the category list. The distance (10 km) and the minimum rating (Any rating) are the defaults. If you changed them, open **More filters** to set them again or select **Clear all**.
3. The two results are **Olive Table** at **9,999 m** and **Market Kitchen** at **10,000 m**. Open **Details** for Market Kitchen to finish the lunch task.
4. To compare, select **Compare** on two or three cards, then **Compare places**. Open a place's details to see its hours and open it in the maps app.

Increasing the restaurant distance to 20 km (open **More filters**) also shows **Cedar Cafe** at **10,001 m** and **Hilltop Grill** at **18,000 m**. The rating filter is inclusive. Results are ranked by the chosen sort order (by default rating, then review count) with a maximum of ten. Comparison selections stay available as you adjust filters. Reload the page for a fresh session.

## Data and source files

Places, ratings, reviews, prices, opening hours and positions are fictional. The bundled images are AI-generated illustrations. The 35 reels are short silent videos made from those illustrations with slow zooms and a blurred background, one per place of the four curated guides. Some sample places share an illustration across guides, and generated guides use neutral illustrations only.

| File | Purpose |
| --- | --- |
| `index.html` and `style.css` | Page layout, controls and responsive design |
| `app.js` | The interface of Explore: search bar, filters, cards, details, comparison |
| `social.js` | The rules of the social layer: likes, reviews, friends, trips, group ranking, login (no page code) |
| `shell.js` | The interface of the social layer: guest and login, reels, friends, trips with the podium and the board, the bell, profile, for restaurants, dark mode |
| `social.css` | Login, navigation and the social views in a glass look |
| `places.js` | The curated guides and the rules: distance, filters, sorting, walking time, opening status, comparison verdict, links to maps and chip labels |
| `cities-data.js` | The city database (generated, see below) |
| `guides.js` | The lookup of a city, the suggestions and the generator of guides |
| `assets/` | Offline destination and place imagery and the 35 reels in `assets/reels` |
| `tools/` | The build tool for the city database |
| `tests/` | Node.js checks, the Robot Framework browser tests and the usability protocol |
| `docs/` | Roadmap, AI assistance log, UX principles and the usability test sheet |
| `.github/` | The workflow that runs all checks on every relevant push |

To add a curated guide, append an entry to `cities` in `places.js` with a stable ID, display name, country, optional region, aliases, named origin, the latitude and longitude of the origin, a hero image stem (or `null`) and a place list. Each place needs a unique ID within the guide, a name, a category (`Restaurants`, `Attractions` or `Stays`), a kind, east and north offsets in metres from the origin, a rating, a number of reviews, a price (`Free`, `€`, `€€` or `€€€`), an image stem, opening hours such as `11:30-14:30 18:00-22:00` and a description. Images resolve to `assets/<stem>.jpg`. Filtering compares the unrounded radial distance with the selected radius, including equality. Add independently calculated expected names and distances in the Node checks and exercise the new guide from the search field in the browser suite. A city that has no curated guide needs nothing: it gets a generated guide.

## Verification and traceability

Demo version for assessment: tag `demo-final` on `main` (the commit that carries the tag; its ID is given in the evidence record because a file cannot contain its own commit ID). Earlier demo version: tag `demo-e196413` (commit `e1964132a20ab10ea2468da002a4eb5c78694438`), the state with AC-01 and AC-02 and the "Widen" change (issue #5, PR #4). The branch `next` stays the working branch.

| Requirement | Check | Evidence |
| --- | --- | --- |
| AC-01: each eligible Barcelona restaurant appears exactly once, including the 10,000 m boundary ([issue #1](https://github.com/fidelith/TripRadar/issues/1)) | Node.js checks in `tests/search.test.cjs`. Robot tests tagged `AC-01` in `tests/acceptance.robot` (exact boundary, 100 predefined searches). | [CI run on `e196413`](https://github.com/fidelith/TripRadar/actions/runs/47879519099): Node.js 7 of 7, Robot 9 of 9 |
| AC-02: at least two of three first-time users open a qualifying restaurant's details unaided within 30 seconds | Manual trial, protocol in [`tests/AC-02-usability.md`](tests/AC-02-usability.md) | 3 of 3 passed, 7.89 s to 9.45 s on `e196413` |
| Keep the traveller's filters when an empty search can be widened ([issue #5](https://github.com/fidelith/TripRadar/issues/5), [PR #4](https://github.com/fidelith/TripRadar/pull/4)) | Robot tests tagged `widen`, regression test tagged `regression` (Reset restores all defaults) | [CI run on `e196413`](https://github.com/fidelith/TripRadar/actions/runs/47879519099). The tests-only commit `05f3552` failed 7 of 9 because the button did not exist yet. |
| AC-03: every place shows an estimated walking time (straight-line distance × 1.3 at 5 km/h) ([issue #7](https://github.com/fidelith/TripRadar/issues/7), branch `next`) | Node.js tests for the rule and the formatting boundary at one hour. Robot tests tagged `AC-03` for cards, details and comparison. | CI run on the pull request into `next` |
| AC-04: a walking-time budget (10, 15, 20, 30 or 45 min) lists only places reachable in that time, including the boundary, and the new Mannheim guide has walking-scale places ([issue #9](https://github.com/fidelith/TripRadar/issues/9), branch `next`) | Node.js tests for the rule, the boundary at 15 and 16 minutes and the combinations. Robot tests tagged `AC-04` for the filter, the boundary, Any time, Reset and Remove time limit. | CI run on the pull request into `next` |
| AC-05 (radar) and AC-06 (map under the radar): retired on 12 December 2026 after feedback from Tom Schneider, who does not want the radar ([issue #21](https://github.com/fidelith/TripRadar/issues/21), branch `next`) | The radar, the map, their tests and the map data were removed. A check asserts that nothing of them is left. They were built in [#11](https://github.com/fidelith/TripRadar/issues/11), [#13](https://github.com/fidelith/TripRadar/issues/13) and [#15](https://github.com/fidelith/TripRadar/issues/15) and stay in the history. | CI run on the pull request into `next` |
| AC-07: after choosing a time to leave every place shows the arrival time and whether it is open on arrival (open until, closes soon, opens later, opens tomorrow); by default only places open on arrival are listed ([issue #17](https://github.com/fidelith/TripRadar/issues/17), branch `next`) | Node.js tests in `tests/hours.test.cjs` for the parser, the status boundaries, hours across midnight, the search filter and the data of every guide. Robot tests tagged `AC-07` for the filter, the unchecked box, the closing-soon status, Reset, the empty result, the details, the comparison and Now. | CI run on the pull request into `next` |
| AC-08: the traveller sorts the places (Best rated, Nearest first, Lowest price, Most reviewed) and limits the price (Free, up to €, up to €€), combined with all other filters ([issue #19](https://github.com/fidelith/TripRadar/issues/19), branch `next`) | Node.js tests in `tests/sort.test.cjs` for each order and its tie-breaks, the ten-place limit after sorting, the price limit and the price data of every guide. Robot tests tagged `AC-08` for the sort control, the price buttons, the combination, Reset, the empty result and the unchanged Barcelona results. | CI run on the pull request into `next` |
| AC-09: the comparison marks the best value in each row and names a pick with reasons ([issue #23](https://github.com/fidelith/TripRadar/issues/23), branch `next`) | Node.js tests in `tests/verdict.test.cjs` for the marks, the points, the tie-breaks, the opening-status rule and the texts. Robot tests tagged `AC-09` for the marks, the pick with its note, equal values, the time to leave and a single place. | CI run on the pull request into `next` |
| AC-10: the details and the comparison open a place in the maps app that fits the device (Apple Maps on iPhone and iPad, the chosen app on Android, Google Maps in the browser otherwise) ([issue #25](https://github.com/fidelith/TripRadar/issues/25), branch `next`) | Node.js tests in `tests/maps-link.test.cjs` for the positions (calculated separately), the three link formats, the platform detection and the distance of every place. Robot tests tagged `AC-10` for the details, the comparison and the note. | CI run on the pull request into `next` |
| AC-11 (retired in AC-27, replaced by likes and the plus): the traveller kept a shortlist of up to seven places per guide with a heart button, an Undo after removing, a shortlist dialog and a comparison of the saved places, kept in the browser ([issue #27](https://github.com/fidelith/TripRadar/issues/27), branch `next`) | Node.js tests in `tests/shortlist.test.cjs` for adding, the limit of seven, removing, restoring and damaged storage. Robot tests tagged `AC-11` for saving, undo, the dialog, persistence per guide, the limit, comparing, the empty state and saving from the details. | CI run on the pull request into `next` |
| AC-12: only the essential filters are shown first (Category, Time on foot, Leave at), the rest sits behind "More filters" with a count of active filters, the time controls appear only when they apply and active filters are chips that remove themselves ([issue #29](https://github.com/fidelith/TripRadar/issues/29), branch `next`, see [`docs/UX-PRINCIPLES.md`](docs/UX-PRINCIPLES.md)) | Node.js tests in `tests/filters.test.cjs` for the chip labels, their order and the count. Robot tests tagged `AC-12` for the first view, the expansion, the number of choices per group, the conditional controls and the chips. | CI run on the pull request into `next` |
| AC-13: a consistent filter bar (same height, corner radius, grids and selected look, "More filters" and "Fewer filters", "Clear all", a stable results area) and an accessibility audit (axe-core, skip link, landmarks, target sizes, focus, announcements) ([issue #31](https://github.com/fidelith/TripRadar/issues/31), branch `next`, see [`docs/UX-PRINCIPLES.md`](docs/UX-PRINCIPLES.md)) | Robot tests tagged `AC-13` (measurements and axe-core audits tagged `audit`). | CI run on the pull request into `next` |
| AC-14: a city database with 2,066 cities from GeoNames and a generated guide of 12 fictional places for every city that has no hand-made guide, found by name, country, plain spelling and other names ([issue #33](https://github.com/fidelith/TripRadar/issues/33), branch `next`) | Node.js tests in `tests/cities-build.test.cjs` (selection, aliases, identifiers) and `tests/guides.test.cjs` (the data, the lookup, the generator for every city). Robot tests tagged `AC-14` for a generated guide, the other spellings, the same places on every visit and the other functions. | CI run on the pull request into `next` |
| AC-15: the search bar has a suggestion list of its own (combobox pattern, ranked results, emphasised letters, keyboard and mouse, readable and at least 44 px per entry) instead of the system list ([issue #35](https://github.com/fidelith/TripRadar/issues/35), branch `next`) | Node.js tests in `tests/suggest.test.cjs` for the ranking, accents, the country form, the limit, the emphasis and the speed. Robot tests tagged `AC-15` for the list, mouse, keyboard, the combobox attributes, the focus ring, a narrow window and an axe-core audit with the list open. | CI run on the pull request into `next` |
| AC-16: the sort list, Leave at and Minimum rating look like the rest of the app (no system look, a drawn chevron, the same height, radius, border and font) and the sort list has a visible label "Sort by" ([issue #37](https://github.com/fidelith/TripRadar/issues/37), branch `next`) | Robot tests tagged `AC-16` that measure the computed styles, the label, the focus ring and the width on a narrow screen. | CI run on the pull request into `next` |
| AC-17 (amended by AC-24, guests no longer see only the login): after login the app frame shows Explore, Reels, Trips, Friends and an account menu. Registration is checked. The session stays until log out. The profile shows likes, friends, trips and the category Reels start with ([issue #41](https://github.com/fidelith/TripRadar/issues/41), branch `next`) | Node.js tests in `tests/social.test.cjs` for login and registration. Robot tests tagged `AC-17` for the login, the frame, the session, the profile and that nothing leaves the page. | CI run on the pull request into `next` |
| AC-18 (amended by AC-25, Reels now open at once): Reels need a city first. Range (5 km, 10 km, 20 km, no limit) and category narrow the feed, the number of matches is shown and with none Start stays disabled ([issue #42](https://github.com/fidelith/TripRadar/issues/42), branch `next`) | `tests/social.test.cjs` (feed, AC-01 boundary at 9,999 m and 10,000 m, category). Robot tests tagged `AC-18`. | CI run on the pull request into `next` |
| AC-19: the feed has one playing video per place, scrolls by reel, likes by heart or double click and has a reviews panel. A review needs a verified visit ([issue #43](https://github.com/fidelith/TripRadar/issues/43), branch `next`) | `tests/social.test.cjs` (likes, reviews, locked until verified). Robot tests tagged `AC-19` (the video plays, arrow keys, the lock, an empty review). | CI run on the pull request into `next` |
| AC-20: friends are found by name or username, a request is accepted after ten seconds and the friendship goes both ways ([issue #44](https://github.com/fidelith/TripRadar/issues/44), branch `next`) | `tests/social.test.cjs` with a fixed clock. Robot tests tagged `AC-20` (the acceptance after ten seconds is waited for). | CI run on the pull request into `next` |
| AC-21: a trip needs a name, a city with reels and at least one friend, and only friends can join ([issue #45](https://github.com/fidelith/TripRadar/issues/45), branch `next`) | `tests/social.test.cjs`. Robot tests tagged `AC-21`. | CI run on the pull request into `next` |
| AC-22: likes in a trip's cities count for the trip, the podium shows three places per category with "N of M like this", ties go by rating and name, a veto removes a place and can be undone ([issue #46](https://github.com/fidelith/TripRadar/issues/46), branch `next`) | `tests/social.test.cjs`. Robot tests tagged `AC-22` with a podium that was calculated by hand. | CI run on the pull request into `next` |
| AC-23: the signed-in views have a glass look, work on a laptop and a narrow window and pass the axe-core audit ([issue #47](https://github.com/fidelith/TripRadar/issues/47), branch `next`) | Robot tests tagged `AC-23`: axe-core over login, reels with the reviews panel, a trip, friends and profile, and no horizontal scrolling at 500 px. | CI run on the pull request into `next` |
| AC-24: a guest can use Explore, watch Reels and compare. Likes, reviews, friends, trips and the profile ask for a login in a window, and after the login the guest's action is carried out. Tabs that need a login show a lock ([issue #49](https://github.com/fidelith/TripRadar/issues/49), branch `next`) | Robot tests tagged `AC-24` for each of these paths. | CI run on the pull request into `next` |
| AC-25: Reels open at once with the last city (Barcelona at first). The filters sit at the top left next to "Change filters". The filter window searches every city and says "There are no reels in ... yet" where none exist ([issue #50](https://github.com/fidelith/TripRadar/issues/50), branch `next`) | Robot tests tagged `AC-25`, among them the position of the filter row. | CI run on the pull request into `next` |
| AC-26: a Compare button in the reels and in the navigation of every view fills the same selection as Explore, three places at most, one city at a time ([issue #51](https://github.com/fidelith/TripRadar/issues/51), branch `next`) | Robot tests tagged `AC-26`. | CI run on the pull request into `next` |
| AC-27: a heart (like) and a plus replace the shortlist in Explore. Any place of any guide can be liked. The "Choose this place" button is gone ([issue #52](https://github.com/fidelith/TripRadar/issues/52), branch `next`) | `tests/social.test.cjs` (likes in generated cities). Robot tests tagged `AC-27`. | CI run on the pull request into `next` |
| AC-28: the suitcase lists the trips and adds a place only to a trip that has its city. The trip page has a board with one place for lunch, dinner, something to see and where to sleep ([issue #53](https://github.com/fidelith/TripRadar/issues/53), branch `next`) | `tests/social.test.cjs` (adding, the slots). Robot tests tagged `AC-28`. | CI run on the pull request into `next` |
| AC-29: the bell shows friend requests (accept or decline), accepted requests and changes on a trip's podium, and never likes ([issue #54](https://github.com/fidelith/TripRadar/issues/54), branch `next`) | `tests/social.test.cjs` (the bell, podium changes). Robot tests tagged `AC-29`. | CI run on the pull request into `next` |
| AC-30: a reel says which friends liked the place, and the comparison has a row "N of M friends" ([issue #55](https://github.com/fidelith/TripRadar/issues/55), branch `next`) | `tests/social.test.cjs` (friends who like). Robot tests tagged `AC-30`. | CI run on the pull request into `next` |
| AC-31: the reels can be narrowed to minutes on foot and to places open on arrival, each reel says what happens if you leave now, and a taste moves matching places to the front ([issue #56](https://github.com/fidelith/TripRadar/issues/56), branch `next`) | `tests/social.test.cjs` (minutes, open on arrival, taste). Robot tests tagged `AC-31`. | CI run on the pull request into `next` |
| AC-32: a restaurant joins with a name, a city and a video. Without a video the form is refused ([issue #57](https://github.com/fidelith/TripRadar/issues/57), branch `next`) | `tests/social.test.cjs`. Robot tests tagged `AC-32`. | CI run on the pull request into `next` |
| AC-33: the profile filters the likes by city and category and groups them by city ([issue #58](https://github.com/fidelith/TripRadar/issues/58), branch `next`) | Robot tests tagged `AC-33`. | CI run on the pull request into `next` |
| AC-34: dark mode is kept across reloads and passes the axe-core audit. The footer stays at the bottom of the window on short pages ([issue #59](https://github.com/fidelith/TripRadar/issues/59), branch `next`) | Robot tests tagged `AC-34`. | CI run on the pull request into `next` |
| AC-35: the plus on a card is the comparison (three at most, a check when selected, works for a guest) and the separate text button "Compare" is gone. Adding to a trip is a suitcase in the details and in the reels ([issue #61](https://github.com/fidelith/TripRadar/issues/61), branch `next`) | Robot tests tagged `AC-35`. | CI run on the pull request into `next` |
| AC-36: the right block of the navigation bar sits at the right in every view, the bar stays fixed at the top while scrolling (also in Explore), the notification window and the account menu are solid, and a reel has no large shadow that the feed cuts off ([issue #63](https://github.com/fidelith/TripRadar/issues/63), branch `next`) | Robot tests tagged `AC-36` (positions, fixed bar, background colour, shadow). | CI run on the pull request into `next` |
| AC-37: a trip can be deleted and a member removed from a trip, each after a question. A friend can only be removed when they are in no trip ([issue #64](https://github.com/fidelith/TripRadar/issues/64), branch `next`) | `tests/social.test.cjs`. Robot tests tagged `AC-37`. | CI run on the pull request into `next` |

Run only the tests for one requirement with `python -m robot --include AC-01 --outputdir test-results tests/acceptance.robot`.

Tools: Robot Framework runs the user workflow in Chrome, and GitHub Actions runs the Node.js and Robot checks on every relevant push ([workflow](.github/workflows/acceptance.yml)). SonarQube Community Build was run once on the application sources for [PR #2](https://github.com/fidelith/TripRadar/pull/2): quality gate passed, no open issues, 95.8% coverage and 0.0% duplication on new code. That temporary scan workflow has since been removed from the repository.

Limits: the data are fictional and the tests cover selected cases in Chrome. AC-02 rests on three participants, one laptop and an observer from the project team. Production readiness has not been assessed.

## Reels, friends and trips

The social layer is a simulation that runs in the browser. Nothing is sent anywhere.

- **Guest and login.** Without a login you can use Explore, watch Reels, read reviews and compare places. Likes, reviews, friends, trips and the profile open a login window and then carry on with what you wanted to do. Tabs that need a login show a lock. The test account is `tom@tripradar.app` with any password. "Create an account" makes a new, empty account that is stored in the browser. Passwords are not stored or checked.
- **Reels.** They open at once with the city you used last (Barcelona at first). The row at the top left shows city, range and category, and "Change filters" opens a window with a city search (every city of the database, the four with reels offered first), range, minutes on foot, "open when I arrive" and your taste. A city without reels says so. The heart or a double click likes a place, the plus adds it to the comparison (the same selection as in Explore), the suitcase adds it to a trip, and a line says which friends liked it and what happens if you leave now.
- **Reviews.** The panel shows reviews of people who were there. To write one, confirm a visit by location or receipt. Both checks are simulated and always succeed after a short wait.
- **Friends.** The three friends at the start and the other people of the list are fictional. A request is accepted after ten seconds. One person (Sofia Rossi) has already asked you, and the bell lets you accept or decline.
- **Trips.** A trip is a group of friends with one or more cities. Every like in those cities counts for the trip. The trip page shows a board with one place for lunch, dinner, something to see and where to sleep, a podium per category with "N of M like this", a veto that can be undone, and the places added with the plus. "Swipe for this trip" opens the feed for the cities of the trip.
- **The bell.** It shows friend requests, accepted requests and changes on a trip's podium (a new number 1 or a new place on it). It does not show likes.
- **Delete and remove.** A trip can be deleted and a member removed from a trip, a friend can be removed. Each asks first. A friend who is in a trip cannot be removed until they are taken out of the trip.
- **Profile.** Your likes, filtered by city and category and grouped by city, and the category Reels start with.
- **For restaurants.** A page in the footer explains how a restaurant joins. The form needs a name, a city and a video and puts the entry "In review".
- **Dark mode.** A button in the header switches the look and the choice is kept.
- **Limits.** The people, the videos, the receipts and the location are not real. Only the four curated guides have reels. The simulation lives in one browser, so two real people cannot share a trip.

## Opening hours

Every fictional place has opening hours, written as `11:30-14:30 18:00-22:30` in `places.js` (`24:00` is midnight, `18:00-02:00` runs past midnight). They are the same on every day and ignore public holidays. When the traveller chooses a time to leave, the app adds the walking time and shows whether the place is open on arrival. A place is open in the minute it opens and closed in the minute it closes. "Now" uses the clock of the device.

## Comparison verdict

The comparison of two or three places marks the best value in each row (distance, walking time, rating, reviews, price). Places that share the best value share the mark, and a row where all values are equal has none. "Our pick" is the place with the highest total of points over walking time, rating and price: one point for every other place it beats and half a point for every tie. With a time to leave, only places that are open on arrival are considered unless none is. Ties go to rating, then distance, then name. It is a simple rule with equal weights on fictional data, not a review.

## Open in Maps

The details and the comparison link to the maps app of the device. The app reads the platform from the user agent: Apple Maps (`https://maps.apple.com/?ll=…&q=…`) on iPhone and iPad, the maps app chosen on the device (`geo:…`) on Android and Google Maps in the browser (`https://www.google.com/maps/search/?api=1&query=…`) everywhere else. The position of a place is the origin of its guide moved by the east and north offsets. The places are fictional, so the pin marks a spot in the real city and not a real business. The app itself sends nothing. A request goes out only when the traveller selects the link.

## Likes and the plus

A heart on every card and in the details likes a place (it needs a login, a guest is asked to log in first). The plus on a card adds the place to the comparison and works for guests. A suitcase in the details and in the reels adds the place to one of your trips when the trip includes the city. Your likes are listed in the profile. The earlier shortlist (AC-11) was retired and replaced by this.

## Interface design

The filters follow progressive disclosure: Category, Time on foot and Leave at are always shown, Distance, Minimum rating and Price sit behind "More filters", which shows how many of them are active. Every filter that is not at its default appears as a chip above the results and one click removes it. No visible group offers more than seven choices. The reasons, the sources and the open points are in [`docs/UX-PRINCIPLES.md`](docs/UX-PRINCIPLES.md).

## Accessibility audit

The Robot suite runs axe-core (WCAG 2.0 to 2.2 A and AA and best practices) over the start views, the open filters with chips, the empty result, the details, the comparison, the login window, the reels with the filter window and the reviews panel, a trip, friends, the profile, the page for restaurants, dark mode and a narrow screen, and measures target sizes, the skip link and the landmarks. The package `axe-selenium-python` (version 3.0.0) provides axe-core 4.10.2, so install it together with the Robot packages. Details and limits are in [`docs/UX-PRINCIPLES.md`](docs/UX-PRINCIPLES.md). A usability test sheet for the filter bar is in [`docs/USABILITY-TEST-FILTERS.md`](docs/USABILITY-TEST-FILTERS.md) and has not been run.

## City database

`cities-data.js` is a city database in a file: 2,066 cities in 146 countries (every city with at least 500,000 inhabitants, every European and every German city with at least 100,000 and Venice), 131 KB. The data come from [GeoNames](https://www.geonames.org) (files `cities15000` and `countryInfo`, licence **CC BY 4.0**, attribution in the footer of the app). `tools/build-cities.cjs` builds the file, so it can be rebuilt:

```sh
node tools/build-cities.cjs --cities cities15000.txt --countries countryInfo.txt --out cities-data.js
```

The four hand-made guides keep their places and photos. Every other city gets a **generated guide** of 12 fictional places (5 restaurants, 4 attractions, 3 stays) around "City centre", made by `guides.js` from word lists and a pseudo-random sequence that is seeded with the identifier of the city: a city always gets the same places. The places say nothing about the real city, the header has no photo and the app says "Generated sample places". A database server was not used on purpose: the app stays a set of static files that works offline and over plain HTTP.

## Optional tests

With Node.js 18 or newer (the CI workflow uses Node.js 22), run the dependency-free search checks from the app folder:

```sh
node tests/search.test.cjs
node tests/hours.test.cjs
node tests/sort.test.cjs
node tests/verdict.test.cjs
node tests/maps-link.test.cjs
node tests/shortlist.test.cjs
node tests/filters.test.cjs
node tests/cities-build.test.cjs
node tests/guides.test.cjs
node tests/suggest.test.cjs
node tests/social.test.cjs
node tests/docs.test.cjs
```

For the browser acceptance suite, install Python (the CI workflow uses 3.12), Chrome and the two optional test packages, pinned to the versions the CI workflow uses. Selenium may need internet access the first time it obtains a matching browser driver.

```sh
python -m pip install robotframework==7.3.2 robotframework-seleniumlibrary==6.7.1 axe-selenium-python==3.0.0
python -m robot --outputdir test-results tests/acceptance.robot
```

The browser suite checks the two boundary cards, comparison and selection, and 100 predefined searches against independent expected result lists. It requires at least 99 exact matches and rejects any card outside the expected set. For an already running local server, add `--variable APP_URL:http://127.0.0.1:8000/` before the suite filename.

## AC-02 usability test

**Result: PASS (3 of 3).** On 12 December 2026, three first-time users outside the project team opened a qualifying restaurant’s details unaided within 30 seconds (7.89 s to 9.45 s) on revision `e196413`. [Read the manual test record and its limits](tests/AC-02-usability.md).

The target is at least two of three first-time participants opening a qualifying restaurant’s details unaided within 30 seconds. Reload between attempts, ask each person to find lunch within 10 km of central Barcelona, and time them until the first restaurant detail appears. Record the revision, filters, restaurant, time and hints. Earlier team timings were preliminary and are not part of this result.
