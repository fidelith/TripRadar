# AC-02 · Find lunch within 30 seconds

**Criterion.** At least two of three first-time users open the details of a qualifying restaurant unaided within 30 seconds. Exactly 30 seconds qualifies. Olive Table and Market Kitchen qualify at 10 km in the Barcelona fixture.

**Verdict · PASS (3 of 3).** Tested on 12 December 2026 on revision `e196413` (`e1964132a20ab10ea2468da002a4eb5c78694438`).

## Test record

| Item | Record |
| --- | --- |
| Date | 12 December 2026 |
| Observer | Tom Schneider |
| Device and browser | MacBook, Google Chrome 155.0.8059.85 |
| Revision | `e196413`, opened as `index.html` from the repository folder |
| Participants | Three first-time users, none of them previously familiar with TripRadar |
| Starting state | Page reloaded before each attempt: Barcelona, All places, 10 km, Any rating |
| Task | “Find a restaurant for lunch within 10 km of central Barcelona and open its details.” |
| Help given | None |
| Filter used | Restaurants, by all three participants |

| Participant | Time to first qualifying restaurant details | Within 30 s |
| --- | --- | --- |
| 1 | 8.33 s | Yes |
| 2 | 9.45 s | Yes |
| 3 | 7.89 s | Yes |

Restaurants opened: Olive Table twice and Market Kitchen once. The assignment of restaurants to individual participants was not recorded.

## Limits

- Three participants and one observer, one laptop and one browser. This is a small manual trial on fictional data.
- The participants’ answers to “What helped or slowed you down?” were not recorded.
- The observer is a member of the project team.
- Earlier team timings (19 s, 22 s and 24 s) came from team members on an unrecorded revision. They are preliminary and are not part of this result.

## Repeat the test

1. Recruit three first-time users outside the project team. Use the same laptop and browser and open `index.html` for the revision you are testing.
2. Before each attempt, reload the page and confirm Barcelona, All places, 10 km and Any rating, with no earlier choice or comparison.
3. Read exactly: “Find a restaurant for lunch within 10 km of central Barcelona and open its details.” Start the timer when the prompt ends. Give no hints.
4. Stop when the details of a qualifying restaurant appear. Record a timeout after 30 seconds. Help or a timeout counts as a failure.
5. Record the participant code, revision, filters used, restaurant opened, time and whether help was given. Afterwards ask what helped or slowed the participant down.
6. AC-02 passes when at least two of three participants succeed.
