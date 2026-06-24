# CV Manager Architecture

## App Layers
- UI (`src/`): profile library, CV builder, template/export flow
- Data (`database/`): SQLite schema for profile and CV composition
- Output (`src/App.tsx` currently): Word generation via `docx`

## Planned Module Split
- `src/features/profile/`: biography, contact, skills, experience CRUD
- `src/features/projects/`: project CRUD and tagging
- `src/features/builder/`: choose sections/items by target role
- `src/features/export/`: template engine and `.docx` generation

## Desktop Runtime
- Wrap with Tauri to provide:
  - native desktop packaging
  - secure local filesystem access
  - local SQLite integration

## Data Flow
1. Load profile + library items
2. Select subset for target CV
3. Generate payload for chosen template
4. Build `.docx` and save locally
