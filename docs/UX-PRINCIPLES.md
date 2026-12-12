# UX and UI principles in TripRadar

This page links every design decision of the interface to its source, to the place where it is built and to the check that keeps it true. Sources are the Wikipedia articles [User interface](https://en.wikipedia.org/wiki/User_interface) and [User experience design](https://en.wikipedia.org/wiki/User_experience_design), read on 12 December 2026, and requests of the project owner. The two articles do not mention progressive disclosure or the limit of about seven items. Those two come from the project owner and are marked as such.

## Interface qualities (article "User interface")

| Quality | How TripRadar applies it | Check |
| --- | --- | --- |
| Clarity | Plain labels ("Leave at", "More filters", "Our pick"). Statuses are words first and a colour second (`Arrive 14:08 · closes 14:30`). Fictional data is stated where it matters (maps note, verdict note). | Robot tests assert the texts (AC-07, AC-09, AC-10) |
| Concision | Only the essential filters are shown first. Controls that do not apply stay hidden. | AC-12 tests: three visible groups, conditional controls |
| Familiarity | Heart button on the photo, a list for the time, removable chips for active filters, the maps app of the device. | AC-10, AC-11, AC-12 tests |
| Responsiveness and feedback | Counters (Saved, More filters), a message after saving or removing, a result line that names every active filter, spoken announcements. | AC-11 and AC-12 tests |
| Consistency | Pills for presets everywhere. Details, comparison and shortlist are dialogs with the same "Back to …" pattern. | Robot tests for the return paths |
| Aesthetics | One calm palette. The radar was removed after the project owner found it visually poor (issue #21). | Review by the project owner |
| Efficiency | One click removes a filter chip. Sorting, comparing saved places and the empty-result shortcuts save steps. | AC-08, AC-11, AC-12 tests |
| Forgiveness | Undo after removing from the shortlist, Reset, chips, "Widen to 10 km", "Remove time limit", "Show closed places". | AC-11 tests and the earlier empty-result tests |
| Least astonishment | Filters never change on their own. Reset keeps "More filters" open. Sorting stays when filters change. | AC-12 and AC-08 tests |
| Permission-driven interface | The field for a time of your own and the box "Only places open on arrival" exist only when they apply. | AC-12 test |

## User experience (article "User experience design")

| Topic | How TripRadar applies it | Check |
| --- | --- | --- |
| Usability (effectiveness, efficiency, satisfaction) | The 30-second task of AC-02 was timed with three first-time users on the demo version. The new layout has not been tested with users yet. | AC-02 record; a new trial is open |
| Information architecture and findability | Filters are grouped by how often they are used. The city search is always visible. Sorting sits next to the results. | AC-12 tests |
| Accessibility (perceivable, operable, understandable, robust) | Native controls, labels for every control, state in `aria-pressed` and `aria-expanded`, text next to colour. A full audit with checks in CI is planned as AC-13. | AC-13 (planned) |
| Honeycomb qualities (useful, credible, valuable) | Useful: the status on arrival after the walking time. Credible: the data are fictional and say so, there are no ads and no accounts. | README and notes in the interface |
| Testing early and often, testing the design and not the user | Every step has tests that run in CI. User tests are still needed for the new layout. | CI; open |

## Requests of the project owner (not from the articles)

| Request | How TripRadar applies it | Check |
| --- | --- | --- |
| Show only the most important filters first and the rest on request | "More filters" holds distance, minimum rating and price and shows how many are active. | AC-12 tests |
| Respect the limit of about seven items | Category has four choices, Time on foot six and Leave at seven. The shortlist holds seven places per guide. | AC-12 and AC-11 tests count them |

## Known limits

- No user test of the new layout and the shortlist has been run.
- Colour contrast and keyboard use have not been audited yet (AC-13).
- The result line repeats the active filters that the chips show. It stays because it is read out by screen readers.
- Chips are 32 px high, the heart button is 44 px. A full check of target sizes belongs to AC-13.
