# TripRadar next: roadmap

The submitted demo version is the tag `demo-e196413`. This branch (`next`) continues the prototype. It stays a prototype with fictional data. Every step has an issue, a testable criterion, a check that runs in CI and a pull request into `next`. Nothing here is merged into `main` without the team's decision.

## Idea

Review sites such as Tripadvisor answer "what is good?" with long lists, ads and reviews from unknown people. TripRadar answers a different question: **"Where can I be, with what I have, in the time I have?"**

- **Time first.** Walking minutes instead of kilometres.
- **See it at a glance.** Every card shows the walking time and, for a chosen time, whether the place is open when you arrive.
- **Transparent decisions.** The comparison names its rule and its reasons and says that it is not a review.
- **Many cities.** 2,066 cities from a city database, four of them with curated places.
- **Decide fast.** Compare two or three places, get a clear pick with reasons and keep a short list.
- **No ads, no account, no tracking.** Everything runs in the browser and works offline.

## Constraints

- Prototype with fictional data. Distances, ratings, hours and prices are invented.
- The app must run as plain static files, also on a plain HTTP sub-domain. Browser features that need HTTPS (Geolocation, service workers, the clipboard API) are not used.
- The AC-01 distance rule (straight-line distance, unrounded, boundary inclusive) and the existing tests stay valid.

## Steps

| Step | Criterion | Summary | Status |
| --- | --- | --- | --- |
| 1 | AC-03 | Estimated walking time on cards, details and comparison | done (#7) |
| 2 | AC-04 | Time budget: filter by minutes on foot, with a new Mannheim guide at walking scale | done (#9) |
| 3 | AC-05 | Radar view: every place on rings that show minutes | retired (#21) |
| 4 | AC-06 | Map background for the radar from OpenStreetMap data (Mannheim) | retired (#21) |
| 5 | AC-07 | Opening hours: status on arrival after the walking time | done (#17) |
| 6 | AC-08 | Sorting and price filter | done (#19) |
| 7 | AC-09 | Comparison verdict: best value per row and a pick with reasons | done (#23) |
| 8 | AC-10 | Open a place in the maps app of the device | done (#25) |
| 9 | AC-11 | Shortlist of up to seven places that stays in the browser | done (#27) |
| 10 | AC-12 | Essential filters first, the rest on request, with chips for active filters | done (#29) |
| 11 | AC-13 | Consistent filter bar and accessibility audit with checks in CI | done (#31) |
| 12 | AC-14 | City database with generated sample guides for 2,066 cities | done (#33) |
| 13 | AC-15 | Search bar with its own suggestion list | done (#35) |
| 14 | AC-16 | Selection lists in the design of the app | done (#37) |

The criteria are written when each step starts, as Given / When / Then with a check. Each step follows the same loop: issue, branch, tests first, implementation, local run, CI, pull request into `next`, review comment, decision.

## Not built

These ideas were named or are obvious next steps. None of them exists yet.

- A ranking that explains itself and shows how few reviews a place has.
- Real data for places, opening hours (days, holidays) and ratings. Everything is fictional.
- Walking-scale places for Barcelona, Lisbon and Madrid. Their distances are in kilometres (they were built for the boundary tests of AC-01), so the walking time filter shows few places there.
- Photos for generated guides and for Mannheim.
- User tests of the features after AC-02. A test sheet for the filter bar exists and has not been run.
- Tests in Safari and Firefox and tests with a screen reader.
- Publishing the app on a web space.
