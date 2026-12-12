# TripRadar next: roadmap

The abgegebene demo version is the tag `demo-e196413`. This branch (`next`) continues the prototype. It stays a prototype with fictional data. Every step has an issue, a testable criterion, a check that runs in CI and a pull request into `next`. Nothing here is merged into `main` without the team's decision.

## Idea

Review sites such as Tripadvisor answer "what is good?" with long lists, ads and reviews from unknown people. TripRadar answers a different question: **"Where can I be, with what I have, in the time I have?"**

- **Time first.** Walking minutes instead of kilometres.
- **See it at a glance.** A radar view that shows every place around the starting point and how long it takes to reach it.
- **Honest ranking.** The ranking explains itself. It never hides a low number of reviews.
- **Decide fast.** Compare two or three places, get a clear pick with reasons and keep a short list.
- **No ads, no account, no tracking.** Everything runs in the browser and works offline.

## Constraints

- Prototype with fictional data. Distances, ratings, hours and prices are invented.
- The app must run as plain static files, also on a plain HTTP sub-domain. Browser features that need HTTPS (Geolocation, service workers, the clipboard API) are not used.
- The AC-01 distance rule (straight-line distance, unrounded, boundary inclusive) and the existing tests stay valid.

## Steps

| Step | Criterion | Summary |
| --- | --- | --- |
| 1 | AC-03 | Estimated walking time on cards, details and comparison |
| 2 | AC-04 | Time budget: filter by minutes on foot, with a new Mannheim guide at walking scale |
| 3 | AC-05 | Radar view: every place on a map of rings that show minutes |
| 4 | AC-06 | Opening hours and "open at" time of day |
| 5 | AC-07 | Sorting and price filter |
| 6 | AC-08 | Comparison verdict: best value per row and a pick with reasons |
| 7 | AC-09 | Short list that stays in the browser |
| 8 | AC-10 | Accessibility checks in CI |

The criteria are written when each step starts, as Given / When / Then with a check. Each step follows the same loop: issue, branch, tests first, implementation, local run, CI, pull request into `next`, review comment, decision.
