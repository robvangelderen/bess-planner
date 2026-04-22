## BESS Planner (V1 foundation)

Lightweight, local-first 2D/3D site planner for BESS layouts (React + TypeScript + Vite + Three.js via react-three-fiber).

### Quick start

```bash
npm install
npm run dev
```

### Core controls

- **Drag & drop**: drag assets from the left panel into the viewport.
- **Select**: click an object (Shift+click toggles selection).
- **Move / Rotate**: use the gizmo (buttons in bottom bar) or press `G` / `R`.
- **Duplicate**: `Ctrl/Cmd + D`
- **Delete**: `Delete` / `Backspace`
- **Undo/Redo**: `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` (or `Ctrl/Cmd + Y`)
- **Fence tool**: press `F`, click points, press `Enter` to finish, `Esc` to cancel.

### Data model

Everything important is serializable (see `src/types/domain.ts`):

- Project metadata/settings (grid, camera, site)
- Asset records (including uploaded GLB/GLTF/FBX references)
- Placed objects with transforms and per-object metadata
- Fence paths store **control points** for future editing
- Each object has **semantic metadata** fields to support later AI export pipelines

### Persistence

- Projects are saved locally in **IndexedDB** (`src/persistence/db.ts`).
- Export/import supports JSON backups; you can optionally embed uploaded models as base64 data URLs.

### Future-ready architecture notes

- Domain model and factories live in `src/domain/` and `src/types/`.
- Rendering is isolated under `src/features/planner/render/`.
- Storage layer is isolated under `src/persistence/`.
- TODO markers are included for future **cloud/multi-user storage** and **AI semantic export**.

