# GAA Team Admin

Take roll call on a phone for LGFA, Camogie or a dual session. Coaches sign in with Google. The team administrator owns a private Google Sheet and two standalone Apps Script projects. Only source code and synthetic test fixtures belong here.

## Celbridge GAA · Girls 2015

**[Open the coaches’ app](https://irishshagua.github.io/gaa-team-admin/)** · [Go straight to attendance](https://irishshagua.github.io/gaa-team-admin/attendance/)

Sign in with the Google account your team administrator has approved. For quick access on match days, add the app landing page to your phone’s home screen.

## At the pitch

1. Check the date, code and venue. The app opens the latest dated non-cancelled event, which can be a future event. Pick a different event if needed.
2. Search by name and tick players as they arrive. **Save attendance** records the ticks. Unticking a previously present player returns them to Unknown. Other absences stay recorded.
3. **Finish session** asks for confirmation, then marks every unticked eligible player absent, including players hidden by search. It does not change the event status. Set Completed in Events for reporting. Coaches can still correct attendance.
4. If another coach saved first, reload and review the new marks before trying again.

## Who can do what?

The owner and every enabled coach can take attendance and correct any non-cancelled event, including completed sessions. Enter a Google email in Coaches column A and tick Enabled in C. The legacy role in B is ignored. The owner manages players, events and access in the private spreadsheet. App access grants no spreadsheet permissions.

Set **Code** in Players to LGFA, Camogie or Dual. Dual players appear on both rolls. Dual events include everyone active and count separately. Use Inactive to keep a player’s history. Tick each registration independently. Outstanding registrations never hide a player from roll call.

In the Celbridge workbook, **Event Attendance** shows dates, codes, opposition, counts and names of players present. The hidden **Attendance Audit** retains individual changes for troubleshooting. Keep it in place for saves.

All enabled coaches can see both codes. Do not assign access if a coach should see only one code. Disable a coach by clearing Enabled. This blocks subsequent requests but cannot erase information already shown on a device.

## Set up another team

See [Spreadsheet layout and installation](SETUP.md) for a blank-sheet setup, sample session, access controls and release checklist. Use separate projects, sheets and keys for each team and environment. Never post real player names, contact details, spreadsheet exports, keys or private backend URLs in issues, logs or pull requests.

## Build and verification

Run `node build.mjs` with Node 24 from the repository root. No npm dependencies or Google login are needed. The build combines the shared request signing helper with each service and embeds the HTML, CSS and browser JavaScript in the phone app. It exercises synthetic rosters, code filtering, conflicting saves, audit updates, invalid signatures, role checks and the phone controls with mocked Google services and a simulated DOM.

GitHub Actions runs the same command and packages two Apps Script projects under **gaa-team-admin**. A green build verifies the package. Live Google permissions, sign-in and phone behaviour still need a separate smoke test.

## Roadmap

- **Availability tracker (planned)** — collect responses before fixtures and training, show outstanding replies and compare expected numbers with actual turnout. Availability should stay separate from attendance so an RSVP never marks a player present.
