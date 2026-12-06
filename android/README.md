# Candy Arcade Android — foundation (not release-ready)

Native search, category filters, daily challenge and last-launch shortcut. The existing games are packaged with the app and loaded from a stable local HTTPS asset origin, not GitHub Pages. The manifest intentionally does not request INTERNET; local file/content access and external navigation are blocked. Existing WebView storage is retained for scores. No JavaScript-to-native bridge.

## Build
Requires JDK 17, Gradle 8.11.1, Android SDK platform 36, and Node 22. From repository root:
```sh
node scripts/prepare-android-assets.cjs
gradle -p android :app:assembleDebug :app:bundleRelease
gradle -p android :app:connectedDebugAndroidTest
```
Debug APK and unsigned release AAB are under android/app/build/outputs. Release signing is intentionally not configured. Do not publish this version.

The instrumentation test launches all 100 games, starts them, checks a painted frame and checks pause. It is not a complete gameplay playthrough or physical-device QA. Verify actual touch gestures, Android lifecycle, score persistence, orientation, performance, UI quality, accessibility, audio, and offline cold-start on representative devices before release.

Existing browser hub is retained for the progress screen until a native progress/favorites implementation is verified. The launcher artwork and native rows are provisional, not final production assets. App ID com.xolver.candyarcade and min SDK 23 are provisional decisions. Older System WebView versions may lack required web features; verify the real compatibility floor.
