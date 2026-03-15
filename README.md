# Cricket Circle

Phase 1 foundation for a private cricket prediction and match-memory app.

## What is included

- simple sign-in stored locally in the browser
- private group creation
- invite-code join flow
- member list per group
- manual match-room creation
- room status columns for upcoming, live, and completed

## Run locally

Open `index.html` in a browser.

Because this is a zero-dependency static app, there is no install step in this workspace.

## Notes

- Data is stored in `localStorage`, so it stays on the same browser until cleared.
- A sample group and a couple of sample rooms are seeded automatically for first-time use.
- This is structured so Phase 2 can add prediction questions, locking, and match scoring on top of the same room/group model.
