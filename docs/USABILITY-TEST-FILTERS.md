# Usability test sheet: the filter bar, the search bar and the sort order

**Status: not run.** This sheet prepares a test of the filter bar, the search bar and the sort order of the `next` version with people who have not seen TripRadar. No result is recorded here. Fill in a copy for each test and keep the filled copies with the tested commit.

The method follows the article "User experience design" (test the design, not the user, with a small number of users, test early and often) and the way AC-02 was run: same laptop and browser for every person, a fresh page for each person, no help.

## Setup

- Open `index.html` of the tested commit in Chrome. Reload before each person.
- Open the Mannheim guide: type "Mannheim" into the search field and press Enter. Say nothing else.
- Start the timer when you have read the task. Stop when the person says they are done or after 90 seconds. Note any help (any help counts as a failure for that task).
- Do not explain the filters. Ask the person to think aloud.

## Tasks

| # | Task (read exactly) | Success | Measure |
| --- | --- | --- | --- |
| 1 | "Show only restaurants that you can walk to in 15 minutes." | Category Restaurants and Time on foot 15 min are set | Seconds, errors |
| 2 | "You want to eat at 12:00. Show only places that are open when you arrive." | Leave at 12:00 and the box "Only places open on arrival" is checked | Seconds, errors |
| 3 | "Show only places that cost up to one euro sign." | Price Up to € is set (behind More filters) | Seconds, first click, errors |
| 4 | "Remove the price limit again, but keep everything else." | The chip or the button Any price removes only the price | Seconds, errors |
| 5 | "Start over with all filters cleared." | Clear all is used and all defaults return | Seconds, errors |
| 6 | "Open the guide for Cologne." (the person types in the search bar) | The guide for Köln opens, by a suggestion or by Enter | Seconds, errors |
| 7 | "Show the cheapest places first." | The sort list is set to Lowest price | Seconds, first click, errors |

## Record for each person

| Item | Person 1 | Person 2 | Person 3 |
| --- | --- | --- | --- |
| Participant code (no names) | | | |
| Date, observer, device, browser | | | |
| Tested commit | | | |
| Task 1: seconds / success / help | | | |
| Task 2: seconds / success / help | | | |
| Task 3: seconds / success / help | | | |
| Task 3: did the person find More filters without help? | | | |
| Task 4: seconds / success / help | | | |
| Task 5: seconds / success / help | | | |
| Task 6: seconds / success / help (which way: suggestion or Enter) | | | |
| Task 7: seconds / success / help | | | |
| Wrong clicks or hesitations (what, where) | | | |

## Questions after the tasks

1. What was easy? What slowed you down?
2. Did you notice the filters behind "More filters"? What did you expect to find there?
3. Was it clear which filters were active? How did you know?
4. Did anything surprise you?

## Decision rule (set before the first test)

The filter bar, the search bar and the sort order pass when at least two of three people finish tasks 1 to 7 without help and at least two of three find "More filters" in task 3 on their own. A task that fails for two people becomes a finding with an issue and a change.
