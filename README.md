# VanishCam — Windows desktop preview

The current phase adds an offline Electron EXE and OBS/Unity virtual camera output.
New Snapchat-style effects and design changes are deferred.

## Desktop packaging

`electron/entry.tsx` reuses the existing workspace without hosted SSR. The renderer
is isolated and sends validated commands to the local Python worker. The embedded
Python 3.12 runtime and Windows x64 wheels are staged outside the repository.

1. Download binary Windows CPython 3.12 wheels for the runtime dependencies in
   `native/requirements.txt` (exclude PyInstaller) into `/tmp/vanish-wheels`.
2. Run `node electron/build.mjs /tmp/vanish-stage/dist` for the desktop-only client.
3. Run `python3 electron/materialize.py /tmp/vanish-stage` in the Lovable sandbox;
   the asset CLI downloads all pointers for offline use.
4. Package `/tmp/vanish-stage` with `@electron/packager`, platform `win32`, arch
   `x64`, Electron `45.7.0`, and `--no-asar` (Python must be a real executable on disk).
   Copy `electron/QUICKSTART.txt` into the release folder.
5. ZIP the entire release folder. The EXE needs the adjacent resources and DLLs.

Run `node --test electron/validation.test.cjs`, `python3 -m unittest
native.test_worker_virtual`, and `bunx vitest run --maxWorkers=2` before packaging.
See `electron/QUICKSTART.txt` for OBS, Zoom, WhatsApp, and preview limitations.
The virtual camera driver is an external prerequisite, not bundled or silently installed.

## Hosted workspace

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
