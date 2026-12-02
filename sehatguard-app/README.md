# SehatGuard local prototype

An offline-first family health organizer prototype based on the attached SehatGuard design document.

## Run the preview

From this folder, run:

```bash
python3 -m http.server 8765
```

Open `http://localhost:8765`. On first launch, create a passphrase. The browser stores the vault encrypted with AES-GCM; the passphrase is not stored. Use a local secure browser context such as `localhost` so Web Crypto is available.

## Build Android APK

The GitHub Actions workflow at `.github/workflows/sehatguard-android-apk.yml` builds a debug APK on pushes to `main` that change this app, and supports manual runs. After a successful run, download `SehatGuard-debug-apk` from the workflow run's **Artifacts** section. This is a debug-signed installable APK for testing; a Play Store release still needs a private release keystore and final release QA.

## Included in this prototype

- Family profiles and profile switching
- Optional religion selection during initial profile setup, with a “Prefer not to say” option and edit support in profile details
- Expanded medicine entry (strength, dose, meal note, schedule, dates, stock, refill and expiry), active/completed courses, dose taken/skip/later records, undo and stock adjustment
- Vitals entry for blood pressure, sugar, temperature, weight, height, oxygen and pulse; readings and a simple recent trend
- Visit and appointment notes
- Local report attachments (PDF/JPG/PNG, up to 8 MB each), with in-app preview and doctor description/instructions; encrypted vault is stored in IndexedDB where available, with a localStorage fallback
- Records tabs for vitals, reports, visits and labs
- Family tools: emergency card and call links, emergency contacts, vaccine records, growth measurements, health expenses, private notes, caregiver handover and doctor summary
- Quick-add sheet for readings, medicines, reports, visits, symptoms and water logs
- Search across medicines, readings, reports and visits
- Encrypted backup export and restore
- Device-language auto-detection and manual selection for English, Roman Urdu, Spanish, French, Arabic, Hindi, Bengali, Chinese, Portuguese, Russian, Indonesian, German, Turkish, and Japanese. Common navigation, record, and settings labels are translated; detailed help and some form text may remain English. Dates and time formatting follow the selected language.
- Branded loading screen and welcome screen with guest, email and Google options
- Local email profile setup and device-local vault unlock
- Five saved appearance themes: Mint Care, Ocean Blue, Lavender, Soft Rose and Night
- Responsive phone layout and offline shell caching
- Mobile keyboard-aware forms with thumb-size submit controls; app shell cache is versioned so APK updates replace previously cached screens

## Production and platform limits

This remains an offline-first browser app wrapped in an Android WebView; the local AES-GCM vault is not migrated to Android Keystore/Room. Email profiles only unlock the vault on the current device; there is no remote account, password reset, or cross-device sync. Google sign-in is a visual entry option and needs an OAuth provider configuration before it can authenticate users. Browser notifications are best-effort while the app is open; they do not replace Android scheduled reminders. Per-profile access locks, Urdu-script RTL, caregiver sharing permissions, Drive backup and production release signing are not implemented. Vaccine dates must come from a child's clinic or health worker; the prototype does not generate a schedule. Growth readings are stored without percentiles or diagnosis. Do not use this prototype as the only record for clinical care.

## QA

Run `node qa.cjs` for crypto, dose-action, stock/undo, dashboard, family tools, vaccination, growth, medicine and quick-add render checks.
