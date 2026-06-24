# CV Manager

Desktop CV builder with live preview, per-CV settings, reusable saved sections, RTL Arabic support, and exports to Word, PDF, HTML, and plain text.

## Requirements

### Web development
- [Node.js](https://nodejs.org/) 20+

### Desktop builds (Tauri)
- [Rust](https://www.rust-lang.org/tools/install) (stable toolchain via `rustup`)
- Windows: [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with the **Desktop development with C++** workload
- macOS: Xcode Command Line Tools (`xcode-select --install`)
- Linux: `webkit2gtk`, `build-essential`, and related Tauri prerequisites ([Linux setup guide](https://v2.tauri.app/start/prerequisites/))

## Quick start

### Browser (frontend only)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

### Desktop app

```bash
npm install
npm run tauri:dev
```

This starts the Vite dev server and opens the native window.

## Production builds

### Web assets

```bash
npm run build
```

Output is written to `dist/`.

### Desktop installer / executable

```bash
npm run tauri:build
```

Bundled artifacts are placed in `src-tauri/target/release/bundle/`:

| Platform | Output |
|----------|--------|
| Windows | `.msi` installer and `.exe` in `bundle/msi/` and `bundle/nsis/` |
| macOS | `.dmg` and `.app` in `bundle/dmg/` and `bundle/macos/` |
| Linux | `.deb`, `.AppImage`, etc. in `bundle/` |

Release builds use optimized Rust settings (`lto`, `strip`, `opt-level = "s"`) defined in `src-tauri/Cargo.toml`.

## Project structure

| Path | Purpose |
|------|---------|
| `src/` | React application |
| `src-tauri/` | Tauri Rust backend, config, and icons |
| `app-icon.svg` | Source icon for regenerating app icons |
| `dist/` | Production web build (used by Tauri) |

## Data storage

All user data is stored locally:

- **CV projects** (content + per-CV settings): browser `localStorage` / Tauri WebView storage
- **Saved sections & subsections**: global `localStorage`
- **Custom fonts**: global `localStorage`

Exports on desktop use a native save dialog (Tauri dialog + filesystem plugins).

## Useful commands

```bash
npm run dev          # Vite dev server
npm run build        # Typecheck + production web build
npm run tauri:dev    # Desktop app in development
npm run tauri:build  # Production desktop bundle
npm run lint         # Oxlint
npx tauri icon app-icon.svg -o src-tauri/icons   # Regenerate app icons
```

## Versioning

Application version is kept in sync across:

- `package.json`
- `src-tauri/tauri.conf.json`
- `src-tauri/Cargo.toml`

Update all three when releasing a new version.
