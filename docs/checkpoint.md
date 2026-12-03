# TripRadar · Lunch within 10 km

Software Life Cycle · 7 December 2026 checkpoint  
Review performed on 3 December 2026 by Codex in the AI team-reviewer role.

A traveller at Plaça de Catalunya wants to find lunch in Barcelona. The workflow ends when Market Kitchen appears by name in the first detail view.

## Acceptance criterion AC-01

With Restaurants, 10 km and Any rating selected, include every test restaurant whose unrounded straight-line distance from the square is at most 10,000 m. Show each qualifying restaurant once.

### Focused implementation prompt

> Build a local Barcelona restaurant search with the four fixed places below. Filter by straight-line distance in metres, including the boundary. Show each match once and let the traveller open its details.

### Reviewed build and run instructions

Download the reviewed build, extract the full ZIP and open index.html in Chrome. Search for Barcelona, select Restaurants, choose 10 km and leave the rating on Any rating. Open Details for Market Kitchen.

[Reviewed commit `5831cfbfadae58433c8eb13de819f18534682b8d`](https://github.com/fidelith/TripRadar/commit/5831cfbfadae58433c8eb13de819f18534682b8d) · [Download the reviewed build](https://github.com/fidelith/TripRadar/archive/5831cfbfadae58433c8eb13de819f18534682b8d.zip)

| Test restaurant | Straight-line distance | Expected at 10 km | Observed in Chrome |
| --- | ---: | --- | --- |
| Olive Table | 9,999 m | Show once | 1 card |
| Market Kitchen | 10,000 m | Show once | 1 card |
| Cedar Cafe | 10,001 m | Hide | 0 cards |
| Hilltop Grill | 18,000 m | Hide | 0 cards |

### Peer feedback and review comment

The group brief recorded a peer’s concern that a restaurant outside the selected radius could still appear. Cedar Cafe tests that concern at just one metre beyond the limit. [Feedback issue](https://github.com/fidelith/TripRadar/issues/1)

I tried two alternative filter rules in memory. A strict less-than check lost Market Kitchen. Rounding to whole kilometres before filtering added Cedar Cafe. The inclusive comparison in metres returned both expected cards.

> AC-01 passed. I checked the complete card list in Chrome. Only Olive Table and Market Kitchen appeared, once each. Opening Market Kitchen showed its name and 10,000 m in the first detail view.

[Review comment linked to AC-01](https://github.com/fidelith/TripRadar/issues/1#issuecomment-7382199743)

## Correction and engineering-tool results

**Initial run · 2 of 3 passed.** The 10 km search passed. During comparison, the floating bar covered Market Kitchen’s Compare button after Olive Table had been selected. Chrome reported that the bar intercepted the click. [Initial run](https://github.com/fidelith/TripRadar/actions/runs/47130916462)

**Correction and repeat review · 3 of 3 passed.** I moved the bar above the results grid so both card buttons stayed accessible. Repeating the same clicks opened the comparison, and choosing Market Kitchen succeeded. [Corrected build](https://github.com/fidelith/TripRadar/commit/5831cfbfadae58433c8eb13de819f18534682b8d)

Robot Framework with SeleniumLibrary ran in Chrome via GitHub Actions. All three browser tests passed on the corrected build. All 100 predefined searches matched their expected ranked lists exactly. The three Node.js checks also passed. [Passing run](https://github.com/fidelith/TripRadar/actions/runs/47131591376) · [Download the Robot Framework report](https://github.com/fidelith/TripRadar/actions/runs/47131591376/artifacts/15733479888)

### What remains unverified

The first-time-user timing criterion remains open. On the same reset laptop, give three new users one unaided attempt each. Record the filters, selected name, time and hints. The target is at least two of three opening a qualifying place within 30 seconds.

## Individual reflection · AI reviewer

I revised the AI-generated floating comparison bar. Keeping the action visible seemed useful. The first Chrome run gave me a specific reason to change its position: the radius test passed, yet selecting Olive Table put the bar over Market Kitchen’s Compare button. I kept the test’s ordinary click and moved the bar above the cards. The repeat run opened the comparison and recorded Market Kitchen as the choice. In my next review, I would check what the first click does to the next control the traveller needs.
