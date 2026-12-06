# Android checkpoint 002 — CI recovery

Previous foundation commit: 4caa24bda9dae9fb6b06da2bbc07ca27a916a98c
Failed workflow: https://github.com/DecoyINDIA/candy-drop/actions/runs/47677436926

Evidence: the SDK install step failed with `sdkmanager: command not found` on Ubuntu 26.04. Android build and emulator steps were skipped. The branch browser workflow's source/game rules step passed; its browser run was still in progress at inspection.

Changes:
- Pin Ubuntu 24.04 and explicitly install Android SDK tools and API 36 / build-tools 35.0.0.
- Verify the SDK before compiling.
- Validate both archives against the generated SHA-256 manifest and check the merged APK for absence of INTERNET permission.
- Upload the compiled APK/AAB immediately after archive verification so emulator failure does not hide a valid build.
- Turn off Wi-Fi and cellular data, and request airplane mode before emulator tests.

These changes are pending CI verification. Do not classify compilation, APK/AAB integrity, or emulator runs as passed until GitHub Actions reports success and test evidence is inspected. Keep the Android foundation branch separate from main until release gates are met. Individual playthroughs, touch controls, audio, lifecycle, visual refinement and physical-device testing remain open.
