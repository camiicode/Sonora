# Architecture

Sonora is an Electron desktop application.

## Processes

- **Main process** (`electron/main`): window management, IPC handlers, database (better-sqlite3), file scanning, metadata (music-metadata).
- **Preload** (`electron/preload`): exposes a safe API to the renderer via contextBridge.
- **Renderer** (`src`): React UI built with Vite, styled with Tailwind CSS, state with Zustand.

## Data

- SQLite database stored locally (local-first).
- Playlists and favorites reference track paths; files are not duplicated.

## Build

- `electron-vite` bundles main, preload, and renderer.
- `electron-builder` packages the Windows installer.
