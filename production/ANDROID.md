# Android production — checkpoint 001

Baseline: `d58524922fa3cbfc1130ffb90e17ccba7323f060` (main). This is a verified **asset inventory and packaging-tool** milestone, not a working Android build or release.

## Evidence
- Git tree and shared catalogue: 100 unique IDs, eight groups, all 305 required nonempty source assets; 1839263 source bytes before packaging/compression.
- Local Node 22 synthetic filesystem fixture suite: 5 passed, 0 failed. Tests cover completeness, malformed IDs, duplicate IDs, hashing, stale removal, repeatability, missing/empty files and unsafe/symlink paths.
- No individual game has been played or verified on Android. Existing browser test coverage was inspected, not executed here.
- Run `node scripts/prepare-android-assets.cjs` in a checkout to generate a deterministic catalogue and integrity manifest under `android/app/build/generated/arcadeAssets`. The existing browser application is unchanged.

## Architecture decision
Native Android catalogue and navigation with a tightly scoped, offline local-origin WebView game surface. Preserve Canvas engines initially, then redesign where actual gameplay warrants it. Do not use an external website or runtime network downloads. Use a single stable local origin for existing score storage. Candy Drop is a separate legacy runtime and needs separate test coverage.

## Next milestone
Build the native catalogue and offline game host; add CI APK/AAB compilation and emulator coverage. Run real-source packaging, browser tests and Android launches for all 100 games; test pause/resume, rotation, audio, input, scores, airplane mode and low-end hardware. Record the evidence per game in `production/android-ledger.json`. Release signing, store assets and independent playthrough reviews remain pending.

## Blockers
Container cannot resolve github.com for git clone and has no Android SDK, Gradle or emulator. GitHub connector read/write works. Do not assert device tests or release readiness without actual build/test evidence.
