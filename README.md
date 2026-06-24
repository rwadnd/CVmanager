# CV Manager

Build, preview, and export professional CVs from one place. CV Manager runs as a **Windows desktop app** and also works in the browser.

![CV Manager preview](docs/screenshots/app.png)

## Download (Windows)

The easiest way to use CV Manager is the Windows installer:

1. Open **[Releases](https://github.com/rwadnd/CVmanager/releases)** on GitHub
2. Download the latest **`CV Manager_*_x64-setup.exe`** file
3. Run the installer and launch **CV Manager** from the Start menu

No Rust, Visual Studio, or Node.js is required to use the installed app.

## Features

- **Multiple CVs** — keep separate CVs in your library (for different roles, languages, or versions)
- **Live preview** — see your CV update as you type, with zoom and A4/Letter page sizes
- **Sections & content blocks** — summary, projects, experience-style entries, bullets, paragraphs, and more
- **Saved sections** — reuse section layouts across any CV
- **Formatting controls** — fonts, spacing, margins, colors, and text styles per CV
- **Custom fonts** — upload your own fonts for preview and export
- **Arabic RTL** — full right-to-left layout for Arabic CVs
- **Export** — Word (.docx), PDF, HTML, and plain text
- **Backup & restore** — import and export a full CV project (content + settings) as a `.cvm.json` file
- **Works offline** — your CVs are stored locally on your computer

## Try a sample CV

An example project file is included if you want to explore the app with real content:

1. Open CV Manager
2. Click **Import CV** on the home screen (or use **Import as new CV** in the editor Export tab)
3. Select [`examples/example-cv.cvm.json`](examples/example-cv.cvm.json)

## Development

For contributors who want to run or build from source:

```bash
npm install
npm run tauri:dev    # desktop app in development
npm run tauri:build  # Windows installer (requires Rust + MSVC Build Tools)
```

Browser-only mode: `npm run dev` then open `http://localhost:5173`.

Building the desktop app from source requires [Node.js](https://nodejs.org/) 20+, [Rust](https://www.rust-lang.org/tools/install), and on Windows the [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/).

## Project layout

| Folder | What it is |
|--------|------------|
| `src/` | App UI and logic |
| `src-tauri/` | Desktop app shell (Tauri) |
| `docs/screenshots/` | README images |
| `examples/` | Sample import files |

## License

This project is provided as-is for personal and educational use.
