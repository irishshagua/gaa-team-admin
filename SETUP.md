# Set up a private team tracker

Use a blank Google Sheet owned by an individual Google account. Keep both script projects private too. Start with invented data. Never copy a different team's live sheet. Set the spreadsheet time zone to Europe/Dublin or change the project time zones to match your club.

## Workbook contract

Tab names and column positions matter. Header labels are suggestions except the audit timestamp. Use static unique text IDs, never row-number formulas. The current capacity is 100 players, 100 events and 100 access entries.

| Tab | Layout |
| --- | --- |
| Players | Rows 2–101. A player ID, B display name, C Code dropdown (LGFA, Camogie, Dual, Inactive), D LGFA registered and E Camogie registered (checkboxes). |
| Events | Rows 2–101. A event ID, B real date, C code, D event type, E venue, F status, G private notes, H match format, I opposition. Optional J/K summary totals. |
| Mobile Attendance | Extend through column CX. C2:CX2 contains event IDs horizontally. A4:A103 contains player IDs vertically. C4:CX103 holds plain text marks. Column B can display names for admins. |
| Coaches | Rows 2–101. A Google account email, B reserved for legacy role labels (can be hidden), C checkbox, D optional name. Use one row per account. Duplicates deny access. |
| Attendance Audit | A1:H1 must start with **Time (UTC)** in A1, followed by Account, Role, Action, Event, Player ID, Before, After. Keep this tab append-only. |

LGFA and Camogie sessions include the named code and Dual players. Dual sessions include all three active codes. Blank, unrecognised and Inactive codes are excluded. The app reads only Players A:C. Registration is tracked independently for each applicable code. Keep IDs stable and mark departing players Inactive to retain history. Older events use the current roster for corrections.

Use LGFA, Camogie or Dual in Events C. Common types are Training, Match, Blitz and Other. Use Planned, Completed or Cancelled in F. Record Go Games or U13 in H and the opponent or blitz opponents in I. These are visible to coaches. Never reuse an ID or move a grid header without its corresponding marks. Keep formulas out of the marks grid. Valid marks are blank, Unknown, Present and Absent.

For a first test, put P001 and Sample Player in Players A2/B2 with LGFA in C2. Enter E001, today's date, LGFA, Training, Test venue and Planned across Events A2:F2. Put E001 in Mobile Attendance C2 and P001 in A4. Leave C4 blank.

An existing Dashboard, registration columns or bound scripts are optional workbook features. This build does not create or replace them. The audit covers changed marks saved through this app only. Direct sheet edits and older web apps bypass its lock and audit.

## Install the build

1. Download the build artifact from a successful trusted main commit. Create two separate standalone projects in Google Apps Script. For each, use its own Code.gs and appsscript.json from the extracted backend or frontend directory. Enable manifest visibility in Project Settings. Keep the Sheets v4 advanced service enabled on the backend.
2. On the backend set the SPREADSHEET_ID script property to the ID between /d/ and /edit in the private sheet URL. Run setup as owner. It checks access and creates TEAM_KEY if missing. Never log the key.
3. Deploy the backend as a web app running as the owner with Anyone access. This exposes a public POST endpoint. It verifies signed requests and checks the account against the sheet. Unauthenticated traffic can still consume Apps Script quota. Keep project editor access restricted to the owner.
4. In frontend script properties set TEAM_URL to the backend /exec address and TEAM_KEY to the same secret. Deploy as User accessing the web app with Anyone with a Google account access. Share only the frontend URL with authorised coaches. The frontend obtains the identity from Google on each request.
5. Check owner access and a rejected second account. Enable that account using synthetic data. Save a tick, reload and check C4 plus an audit row. Test Finish, corrections to Completed sessions and revocation. Test from a phone before live use.

## Existing installations

Back up both live projects and record current deployment versions privately. Before updating a legacy backend that embedded its sheet ID, set SPREADSHEET_ID. Preserve the existing key and URLs. Update existing deployments to new versions to retain links. Roll back by selecting the previous versions. Deleting a project breaks its deployment. Keep the previous system available until the replacement passes the full test.

## Optional GitHub deployment

Build and test uses no secrets. Deploy Apps Script automatically runs on main pushes touching backend, frontend, sign.gs, build.mjs or the deployment workflow. It reruns the tests, checks both targets before writing, then releases the backend followed by the frontend. Unchanged packages are skipped. The two releases are sequential, so a failed frontend may leave the backend updated. Keep API changes backwards compatible. The optional manual run still targets one component and defaults to read-only. Use isolated test projects and synthetic data first. Never point a test frontend at a production backend.

1. In GitHub Settings → Environments create **apps-script**. Select **Selected branches and tags** and allow only the branch **main**. Required reviewers are optional. For automatic releases without a second approval, leave Required reviewers off. Anyone able to change main can then trigger production releases. Protect main and review changes to workflows and scripts before merging. Do not expose credentials to forks or pull requests.
2. Use a dedicated test Google account where practical. In a Google Cloud project enable the Apps Script API and create a desktop OAuth client. Enable API access in [Apps Script settings](https://script.google.com/home/usersettings). Use a trusted local OAuth client to authorise offline access to https://www.googleapis.com/auth/script.projects and https://www.googleapis.com/auth/script.deployments. These permissions extend to other scripts the account can manage. Keep tokens out of chat and source control.
3. Set environment secrets GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN, plus FRONTEND_SCRIPT_ID, FRONTEND_DEPLOYMENT_ID, BACKEND_SCRIPT_ID and BACKEND_DEPLOYMENT_ID. Script IDs come from Project Settings and deployment IDs from Manage deployments. Use IDs only. TEAM_KEY and spreadsheet IDs stay in Google's script properties.
4. Run Actions → Deploy Apps Script → Run workflow on main with publish unchecked. Repeat for the other component. Preflight checks access, type, permissions and unpublished files. It cannot verify script properties. Confirm SPREADSHEET_ID on the backend, then set the GitHub environment variable BACKEND_SHEET_CONFIGURED to true.
5. After reviewing backups, run again with publish checked. This replaces the selected project's source and manifest, creates a version and updates its existing URL. Check the phone app after each component. Script properties are separate. If the run stops after writing source, inspect HEAD and the deployed version before retrying. Restore the prior source and deployment version if needed.

[Google API access](https://developers.google.com/apps-script/api/how-tos/enable) · [Deployment versions](https://developers.google.com/apps-script/concepts/deployments)
