# SpotCue

Professional **offline-first PWA** workstation for designing, editing, versioning, printing, and calling followspot cue sheets in theatre, musicals, opera, touring productions, and cruise residencies.

## Stage 1 Architecture (100% Local-First & Offline)
- **Framework & Tooling:** React 18 + Vite + Tailwind CSS + `lucide-react` + `vite-plugin-pwa` (`registerType: 'autoUpdate'`, full offline Workbox precaching of app bundle, SVG/PNG icons, and offline LEE & Rosco filter catalogs).
- **Decoupled Persistence:** All state reads/writes pass exclusively through [`src/utils/storage.js`](src/utils/storage.js) (`spotcue_workspace_v1`, `schemaVersion: 1`) with `crypto.randomUUID()` entity IDs and ISO timestamps, ready for IndexedDB / Cloud Sync in Stage 2.
- **Strict Crew Privacy Boundary:** Operator personal fields (`birthday`, `teamSport`, `drink`, `vibesNotes`) are segregated in [`src/utils/privacy.js`](src/utils/privacy.js) and stripped from Print, PDF, CSV, and `.spotcue` exports.
- **Bilingual Native UI (`EN` / `ES`):** Instant language switching without marking shows as `Edited`, plus independent export language in **Print / Export**.

## Quick Start

```bash
npm install
npm run dev
```

### Production Build & Offline Preview

```bash
npm run build
npm run preview
```

### Installing as Standalone PWA (Mac / iPad / Desktop)
1. Build and serve the app (`npm run build && npm run preview` or static hosting over HTTPS).
2. Open in Chrome/Edge (macOS/Windows) or Safari (*Share → Add to Home Screen* on iPadOS) to install **SpotCue** as a standalone offline booth application.

## Core Documentation
See [`docs/spotcue_arquitectura_ui_ux.md`](docs/spotcue_arquitectura_ui_ux.md) for the complete architecture, data model, UI/UX wireframes, keyboard shortcuts, and Stage 2/3 roadmap.