# SehatGuard prototype QA

## Checks run

- `node --check app.js` — passed.
- `node --check qa.cjs` — passed.
- `node qa.cjs` — passed: encrypted vault round trip and wrong-passphrase rejection; medicine actions and stock undo; dashboard and family modules; month/day/year record filters; reading date/time defaults; report file type picker and in-app attachment preview structure; doctor description/instructions; overdue dose reconciliation; and weekly medicine adherence percentage rendering.
- Android APK build — will run from GitHub Actions after these changes are pushed.
- Physical Android file-picker and install QA — not run in this workspace.
- Live OAuth login — not run; Google/Firebase OAuth configuration is not connected.

## Implemented behavior checked

The dashboard records overdue scheduled doses as missed, shows a missed-dose notice, and charts the past seven days of scheduled doses marked taken. Vitals records can be filtered by day, month, or year; month view lists dates with readings and opens a selected day's details. Reading and appointment forms prefill dates, and reading submission validates date/time.

Report entry supports PDF/JPG/PNG files up to 700 KB, displays the selected filename, stores the attachment in the encrypted local vault, previews it inside the app, and saves clinician name, description, and instructions alongside the report. The doctor summary includes those report notes.

The app has a back control on subviews and a navigation history for returning to the previous app task. Dashboard layout and chart sizing adjust for phone widths. Language can follow the device setting or be selected as English or Roman Urdu; the interface currently has full text packs for those two languages only, while dates and number formatting follow device locale.

## Release limits

- Android wrapper uses a WebView and local encrypted browser storage; it does not yet use Android Keystore/Room.
- Attachments are limited to 700 KB each to keep the encrypted local vault within browser storage limits.
- Physical device QA is still needed for Android's document chooser and file open behavior.
- Debug APKs are for testing; Play Store publishing needs a private release keystore and release build.
- Google sign-in needs OAuth provider configuration; the current Google sign-in control is not authenticated.
