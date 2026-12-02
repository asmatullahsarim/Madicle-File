# SehatGuard prototype QA

## Checks run

- `node --check app.js` — passed.
- `node qa.cjs` — passed: AES-GCM vault round trip, ciphertext privacy check, wrong-passphrase rejection, medicine dose actions, stock decrement and undo, welcome and email entry, optional religion selection, themes, dashboard, family overview, vaccine records, growth records, doctor summary, medicines list and quick-add sheet rendering.
- Android debug APK build — configured in GitHub Actions; CI build result is pending.
- Device install/interaction QA — not run in this workspace.
- Live OAuth login — not run; no Google/Firebase OAuth client configuration is connected.

## Scope verified

The responsive browser prototype includes local encrypted storage, family profiles, optional religion selection, expanded medicine records, dose tracking, vitals, reports, visits, family emergency and care modules, appearance settings, encrypted backup, and printable doctor summaries.

## Release limits

- The Android wrapper uses a WebView and local encrypted browser storage; it does not yet use Android Keystore/Room.
- The CI APK is debug-signed for testing; Play Store publishing requires a secured release keystore and release QA.
- Email access is local to this device; Google sign-in is a UI option until an OAuth provider is configured.
- Browser reminders do not replace native scheduled alarms.
- Urdu-script RTL, individual profile locks, Android Keystore/Room storage, caregiver sharing permissions and Drive backup are not implemented.
- Vaccine details should follow the clinic or health worker's schedule. Growth records are not interpreted or diagnosed.
- Keep another secure copy of health records; this preview is not a clinical decision tool.
