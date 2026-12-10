# Backlog

Impact: H/M/L for players. Effort: S (< 1 h), M (a session), L (several).

| # | Item | Impact | Effort | Notes |
|---|------|--------|--------|-------|
| 1 | **Choose one Android app**: `android-foundation` (native list) vs `android-webhub-shell` (web hub in WebView) | H | S to decide | Needs owner decision. Whichever wins should take the other's best parts: per-game JUnit cases, real taps, ledger recorder, Gradle wrapper, renderer-crash test. |
| 2 | Portrait fullscreen clips the game menu: the "Let's play" button is cut off when the board is fullscreened on a phone held upright | M | S-M | Seen in the Android WebView; the same fit logic runs in mobile browsers. `fitFullscreen` in `assets/arcade.js`. |
| 3 | Candy Drop (legacy runtime) has no touch, pause-on-leave or save check on Android | M | S | `android-foundation`'s test covers its start and pause; the web-hub branch only checks it loads. |
| 4 | The site root (`/` on GitHub Pages) opens Candy Drop, not the 100-game hub | M | S | Discoverability. Changing `index.html` is user-facing; needs a call. |
| 5 | Android release: signing, Play listing, store art, privacy policy | H | M | Hard gate: Play developer account costs money; signing keys must be owned by you. |
| 6 | Per-game touch-control and full playthrough checks on a real phone | H | L | Ledger fields `playthrough` and `quality_review` are all still pending. |
| 7 | Emulator suite on a low-end and an older-WebView image (minSdk 26 on the web-hub branch, 23 on foundation) | M | M | Real compatibility floor unknown. |
