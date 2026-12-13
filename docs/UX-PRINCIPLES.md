# UX and UI principles in TripRadar

This page links every design decision of the interface to its source, to the place where it is built and to the check that keeps it true. Sources are the Wikipedia articles [User interface](https://en.wikipedia.org/wiki/User_interface) and [User experience design](https://en.wikipedia.org/wiki/User_experience_design), the article [Filter UX and UI Design](https://www.eleken.co/blog-posts/filter-ux-and-ui-for-saas) by Eleken (all read on 12 December 2026), WCAG 2.2 and requests of the project owner. The two articles do not mention progressive disclosure or the limit of about seven items. Those two come from the project owner and are marked as such.

## Interface qualities (article "User interface")

| Quality | How TripRadar applies it | Check |
| --- | --- | --- |
| Clarity | Plain labels ("Leave at", "More filters", "Our pick"). Statuses are words first and a colour second (`Arrive 14:08 · closes 14:30`). Fictional data is stated where it matters (maps note, verdict note). | Robot tests assert the texts (AC-07, AC-09, AC-10) |
| Concision | Only the essential filters are shown first. Controls that do not apply stay hidden. | AC-12 tests: three visible groups, conditional controls |
| Familiarity | Heart button on the photo, a list for the time, removable chips for active filters, the maps app of the device. | AC-10, AC-11, AC-12 tests |
| Responsiveness and feedback | Counters (Compare, More filters), a message after a change, a result line that names every active filter, spoken announcements. | AC-11 and AC-12 tests |
| Consistency | Pills for presets everywhere. Details and comparison are dialogs with the same "Back to …" pattern. | Robot tests for the return paths |
| Aesthetics | One calm palette. The radar was removed after the project owner found it visually poor (issue #21). | Review by the project owner |
| Efficiency | One click removes a filter chip. Sorting and the empty-result shortcuts save steps. | AC-08, AC-12 tests |
| Forgiveness | Reset, chips, undo of a veto, "Widen to 10 km", "Remove time limit", "Show closed places". | AC-11 tests and the earlier empty-result tests |
| Least astonishment | Filters never change on their own. Reset keeps "More filters" open. Sorting stays when filters change. | AC-12 and AC-08 tests |
| Permission-driven interface | The field for a time of your own and the box "Only places open on arrival" exist only when they apply. | AC-12 test |

## User experience (article "User experience design")

| Topic | How TripRadar applies it | Check |
| --- | --- | --- |
| Usability (effectiveness, efficiency, satisfaction) | The 30-second task of AC-02 was timed with three first-time users on the demo version. The new layout has not been tested with users yet. | AC-02 record; a new trial is open |
| Information architecture and findability | Filters are grouped by how often they are used. The city search is always visible. Sorting sits next to the results. | AC-12 tests |
| Accessibility (perceivable, operable, understandable, robust) | Native controls, labels for every control, state in `aria-pressed` and `aria-expanded`, text next to colour. The audit and its checks in CI are part of AC-13. | AC-13 tests (axe-core and measurements) |
| Honeycomb qualities (useful, credible, valuable) | Useful: the status on arrival after the walking time. Credible: the data are fictional and say so, there are no ads and no accounts. | README and notes in the interface |
| Testing early and often, testing the design and not the user | Every step has tests that run in CI. User tests are still needed for the new layout. | CI; open |

## Requests of the project owner (not from the articles)

| Request | How TripRadar applies it | Check |
| --- | --- | --- |
| Show only the most important filters first and the rest on request | "More filters" holds distance, minimum rating and price and shows how many are active. | AC-12 tests |
| Respect the limit of about seven items | Category has four choices, Time on foot six and Leave at seven. A trip board has four slots. | AC-12 and AC-28 tests count them |

## Filter design (article "Filter UX and UI Design" by Eleken)

| Rule of the article | How TripRadar applies it | Check |
| --- | --- | --- |
| Keep frequently used filters visible and put rare ones under "More filters" | Category, Time on foot and Leave at are visible. Distance, Minimum rating and Price are behind the button. | AC-12 tests |
| Always show that filters are active, even when they are hidden | The button shows the number of active hidden filters, and every active filter is a chip. | AC-12 and AC-13 tests |
| Chips with removal per filter and a way to clear all | One click on a chip removes that filter. "Clear all" resets everything and is disabled while nothing is active. | AC-12 and AC-13 tests |
| Do not collapse filter groups by themselves | "More filters" stays open while filters change and after Clear all. | AC-13 test |
| Keep the layout stable while filtering | The line for chips has a fixed height ("No filters applied"), so the results do not move. | AC-13 test measures the position of the results |
| Precise button labels | "More filters" becomes "Fewer filters" when it is open. "Reset" became "Clear all". | AC-13 test |
| Instant results are preferred | Every filter applies at once, without an Apply button. | All filter tests |
| Filtering and sorting are different things | Sorting has its own list next to the results and is not a chip. "Clear all" also restores the sort order. | AC-08 and AC-13 tests |
| Show why an item is in the result | Every card shows walking time, price, rating and (with a time) the status on arrival. | AC-03, AC-07, AC-08 tests |

The article does not give a number of options per group and does not cover accessibility or consistency. The limit of about seven items comes from the project owner. Consistency comes from the article "User interface".

## Consistent controls (AC-13)

Every control in the filter bar is at least 40 px high and has the same corner radius and border. Choice buttons sit in equal-width grids (three, four and two columns). A selected choice has the same fill, text colour and weight in every group, including the category rows. The values are shared tokens in `style.css` (`--control-h`, `--control-radius`, `--selected-bg`).

## Accessibility audit (12 December 2026)

| Check | Result |
| --- | --- |
| axe-core 4.10.2 with the tags WCAG 2.0, 2.1 and 2.2 A and AA and best practices, on the start views, the open filters with chips, the empty result, the details, the comparison, the login window, the reels, a trip, friends, the profile and a narrow screen | no violations after the fix of the landmark (the filters were an `aside` inside `main`) |
| Skip link | "Skip to results" is the first tab stop and moves the focus to the results heading |
| Target size | Interactive elements are at least 36 px high and 24 px wide, the heart is 44 px. The WCAG 2.2 minimum is 24 px |
| Focus | A dialog returns the focus to its opener when it is closed with Esc. The focus ring is a 3 px outline |
| Status messages | Saving a place and removing it are announced in status regions |
| Landmarks and language | one `main`, the filters are a labelled region, one top-level heading, `lang="en"` |
| Search bar | axe-core finds no violation with the suggestion list open |

Trade-off: the button for more filters changes its label as the project owner asked and keeps `aria-expanded`. A screen reader reads "Fewer filters, expanded".

## Search bar (AC-15)

The search bar is a combobox with a list of its own. The list of the browser was almost unreadable (white text on a light background), did not fit the design and could only suggest four cities.

| Quality | How the search bar applies it | Check |
| --- | --- | --- |
| Clarity | Name, country and emphasised starting letters. A disabled entry says "No city found. Try another spelling." | AC-15 tests |
| Familiarity | The pattern of a search field with suggestions. Arrow keys, Enter, Esc and Tab behave as people expect. | AC-15 tests |
| Efficiency | Typing a few letters is enough. Accents, other names and the country ("paris fr") work. The standard list shows the curated guides and the largest cities. | `tests/suggest.test.cjs` |
| Responsiveness and feedback | The number of suggestions is announced, the active entry is marked and the focus is shown around the whole bar. | AC-15 tests |
| Accessibility | Combobox pattern of WAI-ARIA (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"`), entries of at least 44 px, readable contrast. | axe-core audit with the list open |
| Honesty | The tag "Curated" tells the four hand-made guides from the generated ones. | AC-15 test |

## Selection lists (AC-16)

The sort list and the lists "Leave at" and "Minimum rating" no longer use the system look. They share the height, corner radius, border and font size of the other controls (AC-13), show a chevron drawn by the app, a hover colour and a focus ring. The sort list sits in a field with the visible label "Sort by", because filtering and sorting are different things (article of Eleken). The list of options that opens is still drawn by the browser, because an own list would lose the native keyboard and screen reader behaviour. The checks measure the computed styles.

## Reels, friends and trips (AC-17 to AC-23)

| Quality | How the social layer applies it | Check |
| --- | --- | --- |
| Familiarity | The feed follows the pattern of short-video apps: one video per screen, a heart, a comment button, double click to like, arrow keys. | AC-19 tests |
| Clarity | One city has to be chosen before the feed starts, and the number of matches is shown first. The podium names the rank and "N of M like this". | AC-18 and AC-22 tests |
| Efficiency | Likes count for every trip with that city. Nobody sorts likes into groups. | AC-22 tests |
| Responsiveness | Every control gives feedback: pressed state, toast, status announcements. | AC-19 and AC-20 tests |
| Accessibility | Headings in order, one main landmark per view, labelled controls, focus visible, reduced motion respected. The video can be paused. | axe-core audit of all views |
| Honesty | A review needs a visit. A veto is visible and can be undone. | AC-19 and AC-22 tests |

## Guests, the filter row, dark mode and the bell (AC-24 to AC-34)

| Quality | How it is applied | Check |
| --- | --- | --- |
| Do not block people | A guest can use Explore, Reels and Compare. The login opens only when a person is needed, and the wanted action is done after it. A lock shows what needs a login. | AC-24 tests |
| Familiarity and clarity | The filters of the reels sit at the top left next to "Change filters", a city search works like the search bar, and a city without reels says so in plain words. | AC-25 tests |
| Consistency | The comparison is one selection for Explore and Reels, and the heart means the same everywhere. The plus (add to a trip) is a different shape, so the two are not mixed up. | AC-26 and AC-27 tests |
| Feedback without noise | The bell shows requests and changes on a podium. It does not show likes. | AC-29 tests |
| Personal control | Taste, minutes on foot and open on arrival are optional. Nothing is hidden for good. | AC-31 tests |
| Dark mode | Colour tokens and surfaces switch, the choice is kept, and the audit runs in dark mode too. | AC-34 tests |
| Orientation | The footer stays at the bottom of the window. | AC-34 test |

## Known limits

- No user test of the new layout has been run.
- Automated checks cannot replace a test with people, including people who use a screen reader. Nobody has used TripRadar with a screen reader yet.
- The sheet [`docs/USABILITY-TEST-FILTERS.md`](USABILITY-TEST-FILTERS.md) prepares a test of the new filter bar. It has not been run.
- The result line repeats the active filters that the chips show. It stays because it is read out by screen readers.
- Chips are 36 px high and the heart button is 44 px. The target for filter controls is 40 px.
- Everything was tested in Chrome. Safari and Firefox were not tested.
- The suggestion list of the search bar was tested with axe-core and with keyboard tests, not with a screen reader.
- The options that open from a selection list are drawn by the browser.
- The generated places of the other cities are invented from word lists and carry no information about the real city.
- The social layer is a simulation. Nobody tested it with real users or with a screen reader.
- The reels are silent and made from still illustrations.
