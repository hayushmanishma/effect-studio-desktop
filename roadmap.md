# VanishCam desktop roadmap
- [x] Current phase implementation: package a Windows EXE with offline assets and OBS/Unity Capture output bridge.
- [ ] Current phase hardware verification: launch on Windows and test physical webcam plus Zoom/WhatsApp calls — requires a Windows machine and installed virtual driver.
- [ ] Later phase: add free Snapchat-style effects and revise the design (deferred by user).
- [ ] Preserve all five original effects and remove all licensing paths.
- [ ] Build English Electron workspace and secure local engine bridge.
- [ ] Add eight effects and configurable gesture recognition.
- [ ] Bundle models/assets, local settings, camera recovery, virtual output.
- [ ] Run automated effect/gesture/integration tests and verify UI.
- [x] Cross-package portable Windows x64 EXE with embedded Python and Windows wheels.

## Current handoff
- Original engine imported and activation imports/checks removed; native English text cleanup remains.
- Eight new renderers and gesture matcher implemented; all 13 sample atlases rendered successfully using actual native models.
- English workspace source added; seven frontend rule/routing tests pass and latest automatic build is OK.
- Electron main/preload, command validation, offline client packaging, resource materialization, and root metadata cleanup are complete.
- Six virtual-output tests, four Electron bridge/validation tests, seven frontend tests passed. Offline packaged client loads all 13 thumbnails and plays a sample effect without external requests or browser runtime errors.
- Workspace styling remains unfinished and is deferred by request; native English cleanup and full effect regression checks belong to later work.
- Windows launch and actual physical camera/virtual-driver calls are unverified. The downloadable ZIP is an unsigned preview containing VanishCam.exe, not a single-file installer.
