# SehatGuard prototype QA

## Checks run

- `node --check app.js` — passed.
- `node --check qa.cjs` — passed.
- `node qa.cjs` — passed: encrypted vault round trip and wrong-passphrase rejection; medicine actions and stock undo; dashboard and family modules; month/day/year record filters; reading date/time defaults; report file type picker and in-app attachment preview structure; doctor description/instructions; overdue dose reconciliation; and weekly medicine adherence percentage rendering.
- GitHub Actions Android debug APK build — passed for commit `1e9e4e11a17a275b9c1cc88a4dc1b1dfc99cd9b5`; the build, sync and artifact upload steps all succeeded.
- Mobile layout regression checks — passed: device-width viewport, keyboard-aware height, safe-area spacing, scrollable mobile forms, and v3 shell-cache refresh are present.
- Physical Android file-picker and install QA — not run in this workspace.
- Live OAuth login — not run; Google/Firebase OAuth configuration is not connected.

## Implemented behavior checked

The dashboard records overdue scheduled doses as missed, shows a missed-dose notice, and charts the past seven days of scheduled doses marked taken. Vitals records can be filtered by day, month, or year; month view lists dates with readings and opens a selected day's details. Reading and appointment forms prefill dates, and reading submission validates date/time.

Report entry supports PDF/JPG/PNG files up to 8 MB, displays the selected filename, stores the attachment in the encrypted local vault, previews it inside the app, and saves clinician name, description, and instructions alongside the report. The encrypted envelope is persisted in IndexedDB where available, with localStorage fallback.

The app has a back control on subviews and a navigation history for returning to the previous app task. Dashboard layout and chart sizing adjust for phone widths. Mobile forms resize with the Android keyboard, remain scrollable, and keep submit buttons reachable; safe-area padding supports edge-to-edge screens. The app shell cache was bumped so an installed build fetches the new UI after updating. Language can follow device settings or be selected from 14 languages (English, Roman Urdu, Spanish, French, Arabic, Hindi, Bengali, Chinese, Portuguese, Russian, Indonesian, German, Turkish, and Japanese). Navigation and common record/settings labels are translated; detailed form and help content still includes English, so full worldwide localization is not complete. Date and time formatting follows the selected language.

## Release limits

- Android wrapper uses a WebView and local encrypted browser storage; it does not yet use Android Keystore/Room.
- Attachments are limited to 8 MB each. The Android system file picker has not been physically exercised on a device, so this build change improves file selection and storage handling but does not prove the user's original picker issue is fixed on their phone.
- Physical device QA is still needed for Android's document chooser and file open behavior.
- This workspace cannot confirm the user's physical phone resolution, screen rotation, or touch behavior; on-device verification remains needed after installing the updated APK.
- Debug APKs are for testing; Play Store publishing needs a private release keystore and release build.
- Google sign-in needs OAuth provider configuration; the current Google sign-in control is not authenticated.
