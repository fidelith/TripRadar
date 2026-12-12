# AI assistance log for `next`

Work on `next` is done by Claude Code (an AI coding assistant) at Tom Schneider's direction. The log records what the AI produced, what was revised or rejected and how the result was checked. Entries are added as the work happens.

| Date | Step | What the AI produced | Revised or rejected | How it was checked |
| --- | --- | --- | --- | --- |
| 2026-12-12 | Roadmap | Draft of the idea, constraints and eight steps in `docs/ROADMAP.md` | Geolocation and a service worker were rejected for the first version because they need HTTPS and the target host serves plain HTTP | Not yet reviewed by the team. The HTTP-only constraint came from Tom |
| 2026-12-12 | AC-03 walking time | Issue text with the criterion, failing Node.js and Robot tests first, then `walkingMinutes`, `formatWalk`, the card, detail and comparison output, a walking icon and the styles | The first layout put four values in the detail row. A narrow-screen rule with two columns was added. The walking icon is hand-drawn and was checked by eye | Node.js 11 of 11 and Robot 11 of 11 passed locally, including all nine earlier tests. Screenshots at 1366 and 390 px width were reviewed. CI on the pull request is the shared record |
