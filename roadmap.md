# VanishCam desktop roadmap
- [x] v1.0.1: correct MediaPipe vision import and enforce bundled-Windows-Python import/CSS smoke gate before packaging.
- [x] v1.0.1: move bounded model inference off the video loop, reduce inference resolution, request MJPEG capture, and report actual delivery FPS.
- [x] v1.0.1: ship workspace CSS, order-independent virtual connection, and persistent bounded startup error messages.
- [x] v1.0.1: investigate DroidCam and document OBS → DroidCam Video fallback in the app and quickstart; no direct DroidCam backend claimed.
- [x] v1.0.1: deliver inspected new ZIP; 3,973 entries verified with EXE, corrected worker, offline assets, linked CSS and passed smoke report.
- [ ] Real Windows 10 acceptance: physical camera FPS, gesture/effect quality, Zoom and WhatsApp calls — requires the user's machine and installed drivers.
- [ ] Later phase: new free Snapchat-style effects — still deferred.
- [x] Sketch-based redesign: layered effect carousel, search, translucent navigation, bottom controls, shapes and themes; verified with browser interactions and 12 passing frontend tests.

## Verification
- 10 frontend tests, 5 Electron tests, and 7 focused Python tests pass.
- Actual staged Windows Python imports worker successfully under Wine; packaged CSS smoke passes. Wine is not real Windows hardware verification.
- Offline packaged-client checks at 1440×940 and 900×650: 13 images loaded, styles present, Connect issues start→virtual, errors survive stop, no runtime errors. Layout/scrollable help also checked at 390×844.
- Synthetic Linux Itachi tracking benchmark at 960×540: 29.9 delivered FPS, 60 tracking results over six seconds, mean render/JPEG cost 1.0ms. Not a Windows webcam measurement or full effect benchmark.
- Broader imported legacy suite is not green: 80 tests ran, 2 failures and 10 errors (legacy menus/licensing expectations, missing assets and headless GUI paths); not presented as a passed regression suite. No new effects changed.
