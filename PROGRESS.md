# Progress

Running log for whoever picks this up next. Newest session first.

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
