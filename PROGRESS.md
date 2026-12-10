# Progress

Running log for whoever picks this up next. Newest session first.

## 2026-12-11: renamed to Arcade Fox

### Asked
The final name is **Arcade Fox**; rebrand everything.

### Done
- Every name for the product (Candy Arcade, Arcade Run, Arcade Universe) is now Arcade Fox: hub and game pages, wordmark, portal, README and docs, brand SVGs (banner renamed to `arcade-fox-banner.svg`), generators, tests, `package.json`.
- Android: app name, theme, Gradle project and Kotlin package are Arcade Fox; `applicationId` is now `com.decoyindia.arcadefox`.
- Saves: the key is `arcade-fox-v1`; old `candy-arcade-v1` saves are read when no new save exists, so web players keep their progress (unit-tested).
- Unchanged on purpose: the game **Candy Drop**; the GitHub repo/Pages URL `candy-drop`; the signing key alias `candy-arcade-website` (lives in the local keystore); historical names in the entries below.

### Next
- The new `applicationId` installs beside v1.0.0 instead of upgrading it, and Android saves don't carry over. Ship the next APK as Arcade Fox and update the Xolver listing.
- Renaming the GitHub repo and this folder is a manual step if wanted (Pages URLs in README would change).

## 2026-12-10 (evening): published

### Asked
Push, and publish on Xolver like the other apps.

### Done
- Pushed `main`: GitHub Pages now serves phone play (checked live).
- **Android release `v1.0.0`** on [GitHub Releases](https://github.com/DecoyINDIA/candy-drop/releases/tag/v1.0.0): `CandyArcade-1.0.0-android-universal-signed.apk` (2.5 MB, 100 games bundled) + `SHA256SUMS`. Signed APK installed and played on the API 36 emulator.
- **Signing**: the release build signs with `android/.signing/website.p12` (password in `website.password`), same pattern as Orihon. Both are git-ignored and exist only on this PC.
- **Xolver Apps** (`DecoyINDIA/xolver.com` `main`): Arcade Fox is now "Download available" for Android + Web, with Get (APK) and "Play in browser" side by side, and a store icon. Deployed to Hostinger and checked live at https://xolver.in/products/arcade-fox/.
- **CI fixes**: the Android job failed at SDK setup (`setup-android` default installs the retired `tools` package), and the browser job failed on Balance Box because Chromium's `(pointer: coarse)` read false after earlier touch tests, so the test clicked instead of tapping. Both fixed.

### Decisions and why
- Website key, not a Play key: matches how Orihon ships on Xolver; a Play Store edition would get its own key later.
- Version 1.0.0 / versionCode 1. **Every update must bump versionCode and use the same key**, or it won't install over 1.0.0.

### Next 3 steps
1. Back up `android/.signing/` somewhere safe (password manager or offline drive). Losing it means users must uninstall to update.
2. Try the APK on a real phone (tilt, vibration, thumb reach).
3. Tap-to-select for the puzzle boards that still ignore taps (BACKLOG 8).

## 2026-12-10 (later): phone-native controls

### Asked
Keep both Android apps but merge the web-hub one to `main`; make every game feel like a native phone game (thumb controls, tilt for racing, etc.), and check all games.

### Done (pushed 2026-12-10)
- Merged `android-webhub-shell` into `main` (`fdb9f24`). `android-foundation` stays on its own branch, untouched.
- **Audit** (`scripts/audit-touch.cjs`): before this work, a landscape phone could not show the board and the controls together in any game (controls sat under the board, below the fold), and tapping the board did nothing in 39 of 99 games (mostly action games, where buttons are the right input; the puzzle ones are BACKLOG 8). Also found and fixed a runtime bug: a quick tap on the board was dropped because lifting the finger fired `pointerleave` first.
- **Phone play** (shared runtime, all 99 runtime games, no per-game code): starting a run with a finger goes full screen. Board on top, controls under the thumbs:
  - arrow controls → thumb stick (8-way, dead zone; single-axis pill for left/right-only games); labelled directions → cross; actions → round buttons on the right, main action biggest and in the corner;
  - two thumbs at once, fingers slide between buttons, short vibration on presses/hits/game over (toggle, saved);
  - **tilt to steer** in 8 driving/steering games and **tilt to move** in 4 rolling games (toggle per game, off by default, recalibrates to however the phone is held at start, gentle tilt = gentle steering); iOS permission prompt handled;
  - **swipe** on the board for Crate Escape and Serpent Garden;
  - Back (gesture/button) pauses and leaves full screen instead of leaving the game; ✕ button does the same;
  - upright and sideways layouts; status line moves into the top bar sideways.
  - A mouse click still gets the normal page (a touch laptop gets phone play only when tapped).
- Per-game tuning lives in one table, `TOUCH` in `assets/core.js`; documented in `docs/game-api.md`.
- Android: added the `VIBRATE` permission (normal permission, no prompt). The emulator suite now taps with real finger events (the old taps reported an unknown tool, which pages treat as a mouse), checks that every game enters phone play with its thumb pad on screen, and a new test checks Back pauses phone play and stays in the game. **105/105 passed** on `candy_arcade_api36`; ledger updated.
- Emulator runs surfaced two runtime fixes: re-fitting phone play inside the resize observer caused "ResizeObserver loop" console errors (now deferred to the next frame), and pad buttons no longer use backdrop blur (costly on low-end GPUs).
- Results: 396 unit tests, 210/210 browser checks, `verify-all` clean, Android 105/105.
- Tests: unit tests for stick/tilt/swipe math, the touch table, and saved settings. Browser: every game now runs a phone-controls check (pad on screen, targets ≥ 44 px, no overlaps, real touch holds and releases); plus multi-touch/slide/vibration/Back/leave, tilt and swipe tests. `SMOKE_ONLY=<regex>` runs a subset.

### Decisions and why
- Phone play is triggered by the input used to start (finger vs mouse), not by screen size: touch laptops and desktop testing keep the page layout.
- Tilt is opt-in: surprise steering from how someone happens to hold the phone is worse than none.
- Controls overlay the board's edges sideways, like native games, instead of shrinking the board.

### Next 3 steps
1. Push `main` (deploys Pages) once you're happy; then CI runs the Android emulator suite for the first time on GitHub.
2. Try it on a real phone (tilt sensitivity, vibration strength, thumb reach) and tune `tiltAmounts` dead zone / full-tilt angles.
3. Tap-to-select for the puzzle boards that still ignore taps (BACKLOG 8).

## 2026-12-10

### State at start
- No PROGRESS.md or BACKLOG.md existed.
- Local `main` had diverged from `origin/main`: origin's history had been rewritten (same trees, new hashes) and carried two newer commits (bug fixes `d585249`, Android asset inventory `7f3081d`). Local `main` was reset to `origin/main`; the old local tip is kept as branch `backup/pre-sync-2984302` (identical content, nothing lost).
- Web arcade: 100 games, live on GitHub Pages from `main`. All tests green.

### Done (on `main`, not pushed)
- `f612bc5` The Android asset symlink test now skips on Windows without Developer Mode instead of failing.
- `4470f82` "Copy my score" links point to the public site when the game runs inside the Android app (both app origins handled), with tests.

### Done (local branch `android-webhub-shell`, not pushed)
- Offline Android app (Kotlin, ~200 lines) that hosts the existing web hub in a WebView served by `WebViewAssetLoader`. No INTERNET permission; off-bundle requests get a 403. Pauses runs when the app is left, fullscreen button works, back exits fullscreen then goes back, renderer crashes rebuild the screen.
- `AllGamesTest`: one case per game. Real tap on "Let's play", half a second of play, pause on leaving the app, run saved. `AppShellTest`: hub loads offline, network refused, scores survive closing the app, foreign URLs rejected, renderer crash recovery.
- **Result: 104/104 passed** on an API 36 x86_64 emulator (WebView 133). Recorded into `production/android-ledger.json` by `scripts/record-android-evidence.cjs`.
- CI job that builds the APK and runs the emulator suite (not yet run on GitHub).

### Found: two Android implementations
`origin/android-foundation` (pushed 2026-12-06) already has a native-catalogue Android app (Java, `com.xolver.candyarcade`), the direction `production/ANDROID.md` chose. Its CI had never passed. I built it here and **its single all-games emulator test passed** too (first real evidence for that branch; not recorded on the branch). It lists games without artwork, favorites or the progress page.

My branch does the opposite trade: it reuses the full web hub (art, favorites, progress, daily pick) with less native code, and has finer per-game tests. I did not merge either into `main`: ANDROID-002 says to keep Android off `main` until release gates are met, and choosing between them is your call.

### Decisions and why
- Did not push anything: pushing `main` deploys GitHub Pages (production).
- Android work kept on a branch, not `main`, per ANDROID-002.
- Created emulator AVD `candy_arcade_api36` on `D:\AndroidAVD` because `C:` has about 5 GB free.
- Gradle's shared transforms cache had 63 half-written entries that broke every build; moved them (not deleted) to the session scratchpad and stopped one idle Gradle daemon.

### Next 3 steps
1. Pick the Android direction (native catalogue, web-hub shell, or merge the best of both), then let CI prove it on GitHub.
2. Fix the portrait-fullscreen menu clipping (see BACKLOG).
3. Release prep: signing key, Play listing, privacy note; all need your decisions (Play account costs money).
