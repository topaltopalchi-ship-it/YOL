# YOL Android Offline Product Architecture

## Product boundary

The target deliverable is an installable Android application that runs the 20 cognitive-game rooms without a website, cloud account, remote API, or internet connection during normal use.

This branch establishes an offline-only Android build contract. It does not claim that the complete product is already production-ready or that all local data storage has been hardened for clinical records.

## Runtime architecture

- Capacitor 7 packages the Vite-built game assets into the Android application.
- Game assets must be bundled in the APK; runtime gameplay must not depend on a remote website or CDN.
- The Android build sets `VITE_YOL_OFFLINE_ANDROID=true`. In this mode, the application forcibly clears the API URL and author token and disables remote session upload, even if other build variables are accidentally supplied.
- Session events and reports remain on the device. Existing implementation currently uses WebView localStorage and keeps a rolling history of up to 20 sessions.
- The local specialist workflow can inspect locally stored sessions and import JSON reports. Existing text/JSON/PDF-print export paths should be retained and verified on Android.
- Cloudflare Worker, PostgreSQL, Supabase, remote authentication, and session-upload grants are not runtime dependencies of this offline product.

## Data handling and safety boundaries

- No remote upload is part of the Android offline build.
- The current localStorage implementation is a prototype storage layer, not encrypted clinical-grade storage. Do not store identifiable patient information in it until encrypted storage, device access controls, retention, backup, deletion, and recovery behavior have been reviewed.
- Patient codes should be pseudonymous. Avoid names, contact details, and direct identifiers in gameplay records.
- Reports are descriptive observations only. They are not validated diagnostic tests and must not generate disorder probabilities or diagnoses.
- The consent screen and data-handling text must be revised to state accurately that the Android offline build stores data locally and does not transmit it.

## Verification required before release

1. Build debug and signed release APKs.
2. Install on representative Android phones/tablets.
3. Enable airplane mode before first launch; verify all 20 rooms, local reports, history, import, and exports work.
4. Inspect network activity and packaged assets to confirm there are no runtime network dependencies or data uploads.
5. Test app force-close, device restart, low-storage behavior, interrupted sessions, and data retention/deletion.
6. Replace localStorage with a more robust, encrypted local database before storing real clinical records.
7. Perform privacy/security review and usability testing with clinicians.
8. Keep scientific validity, reliability, and normative validation separate from software QA.

## Out of scope

A public website, online clinician portal, cloud database, account subscription service, and remote report synchronization are not part of the requested offline Android deliverable.
