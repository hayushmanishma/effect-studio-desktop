# VanishCam desktop roadmap
- [ ] Preserve all five original effects and remove all licensing paths.
- [ ] Build English Electron workspace and secure local engine bridge.
- [ ] Add eight effects and configurable gesture recognition.
- [ ] Bundle models/assets, local settings, camera recovery, virtual output.
- [ ] Run automated effect/gesture/integration tests and verify UI.
- [ ] Build/test portable Windows x64 package — requires Windows build runner and physical camera/virtual driver.

## Current handoff
- Original engine imported and activation imports/checks removed; native English text cleanup remains.
- Eight new renderers and gesture matcher implemented; all 13 sample atlases rendered successfully using actual native models.
- English workspace source added; seven frontend rule/routing tests pass and latest automatic build is OK.
- Remaining: workspace styling, root metadata cleanup, Electron main/preload/packaging, native resource materialization, native regression tests, UI interaction verification, and Windows build/hardware verification.
- Work paused because workspace credits ran out; implementation is not ready for desktop use.
