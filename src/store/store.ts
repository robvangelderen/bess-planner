import { create } from 'zustand'
import type { AssetRecord, Id, PlacedObject, Project, SurfaceScatterInstance, Transform } from '@/types/domain'
import { createNewProject } from '@/domain/project'
import { createId } from '@/domain/ids'
import { resolveFenceVertexXZ, snapPositionXZ, snapRotationY } from '@/domain/math'
import { generateScatterXZSamples } from '@/domain/surfaceScatter'
import { createSolarArrayObject } from '@/domain/objectFactories'
import { allocateDuplicateDisplayName } from '@/domain/placedObjectDuplicateName'
import { polygonAreaHectares, polylineLengthM } from '@/domain/measureGeometry'

export type ToolMode = 'select' | 'fenceDraw' | 'surfaceDraw' | 'solarDraw' | 'measureDraw'

export type MeasureOverlayState = {
  points: Array<[number, number]>
  closed: boolean
  pathLengthM: number
  areaHa: number | null
}

type PolygonDraft = {
  points: Array<[number, number]> // x,z
  closed: boolean
  preview: [number, number] | null
}

type FenceDraft = PolygonDraft
type SurfaceDraft = PolygonDraft

type HistoryState = {
  past: Project[]
  future: Project[]
}

type UIState = {
  tool: ToolMode
  gizmoMode: 'translate' | 'rotate'
  fenceDraft: FenceDraft | null
  surfaceDraft: SurfaceDraft | null
  solarDraft: PolygonDraft | null
  measureDraft: PolygonDraft | null
  measureOverlay: MeasureOverlayState | null
  lastSavedProjectId: Id | null
  interacting: boolean
  viewportTheme: 'dark' | 'light'
  orbitTarget: 'world' | 'selection'
  cameraRig: 'planner' | 'free'
  /** Set by welcome screen; TopBar opens the load dropdown then clears this flag. */
  loadPanelRequested: boolean
  /** Applies to new fences created while the fence tool is active. */
  fenceDrawShowTexture: boolean
}

export type AppState = {
  project: Project
  history: HistoryState
  ui: UIState

  newProject: (name?: string) => void
  /** Clears placed objects and selection; keeps project metadata, site, camera, grid, and assets. */
  resetScene: () => void
  setProject: (project: Project) => void
  updateProject: (updater: (p: Project) => Project) => void

  undo: () => void
  redo: () => void

  setTool: (tool: ToolMode) => void
  setGizmoMode: (mode: UIState['gizmoMode']) => void
  setFenceDrawShowTexture: (show: boolean) => void
  clearFenceDraft: () => void
  setFenceDraftPreview: (xz: [number, number] | null) => void
  addFencePoint: (x: number, z: number) => void
  finishFence: (opts?: { closed?: boolean; force?: boolean }) => void
  clearSurfaceDraft: () => void
  setSurfaceDraftPreview: (xz: [number, number] | null) => void
  addSurfacePoint: (x: number, z: number) => void
  finishSurface: (opts?: { closed?: boolean; force?: boolean }) => void
  clearSolarDraft: () => void
  setSolarDraftPreview: (xz: [number, number] | null) => void
  addSolarPoint: (x: number, z: number) => void
  finishSolarArea: (opts?: { closed?: boolean; force?: boolean }) => void
  setMeasureDraftPreview: (xz: [number, number] | null) => void
  addMeasurePoint: (x: number, z: number) => void
  finishMeasure: (opts?: { closed?: boolean; force?: boolean }) => void
  clearMeasureDraft: () => void
  scatterFoliageForSurface: (surfaceId: Id) => void

  selectOnly: (id: Id | null) => void
  toggleSelection: (id: Id) => void
  /** Add to multi-selection without removing others (Shift+click). */
  addToSelection: (id: Id) => void
  /** Remove from multi-selection (Ctrl/Cmd+click). */
  removeFromSelection: (id: Id) => void
  clearSelection: () => void
  setSelection: (ids: Id[]) => void

  addObject: (obj: PlacedObject, opts?: { select?: boolean; commit?: boolean }) => void
  deleteSelected: () => void
  duplicateSelected: (opts?: { inPlace?: boolean }) => void

  upsertAsset: (assetId: Id, asset: AssetRecord, opts?: { commit?: boolean }) => void

  /** Push current project to undo history without mutating (use before a burst of `commit: false` edits). */
  pushUndoSnapshot: () => void
  updateObject: (id: Id, updater: (obj: PlacedObject) => PlacedObject, opts?: { commit?: boolean }) => void
  updateObjectTransform: (id: Id, partial: Partial<Transform>, opts?: { commit?: boolean }) => void
  /** @param opts.skipCommit Use after an operation that already called `commit` (e.g. shift in-place duplicate). */
  beginInteraction: (opts?: { skipCommit?: boolean }) => void
  endInteraction: () => void
  setObjectTransformLive: (id: Id, transform: Transform) => void
  /** Batch-update transforms during one gizmo drag (multi-select). */
  setObjectsTransformsLive: (updates: Record<Id, Transform>) => void

  applySnappingToTransform: (t: Transform) => Transform

  requestLoadPanel: () => void
  clearLoadPanelRequest: () => void
}

const MAX_HISTORY = 80

function emptyPolygonDraft(): PolygonDraft {
  return { points: [], closed: false, preview: null }
}

function cloneProject(p: Project): Project {
  // Structured clone is supported in modern browsers; keep fallback for safety.
  if (typeof structuredClone === 'function') return structuredClone(p)
  return JSON.parse(JSON.stringify(p)) as Project
}

function commit(get: () => AppState, set: (fn: (s: AppState) => Partial<AppState>) => void) {
  const { project, history } = get()
  const past = [...history.past, cloneProject(project)]
  const trimmed = past.length > MAX_HISTORY ? past.slice(past.length - MAX_HISTORY) : past
  set(() => ({
    history: { past: trimmed, future: [] },
  }))
}

export const useAppStore = create<AppState>((set, get) => ({
  project: createNewProject(),
  history: { past: [], future: [] },
  ui: {
    tool: 'select',
    gizmoMode: 'translate',
    fenceDraft: null,
    surfaceDraft: null,
    solarDraft: null,
    measureDraft: null,
    measureOverlay: null,
    lastSavedProjectId: null,
    interacting: false,
    viewportTheme: 'light',
    orbitTarget: 'world',
    cameraRig: 'planner',
    loadPanelRequested: false,
    fenceDrawShowTexture: true,
  },

  requestLoadPanel: () => set((s) => ({ ui: { ...s.ui, loadPanelRequested: true } })),
  clearLoadPanelRequest: () => set((s) => ({ ui: { ...s.ui, loadPanelRequested: false } })),

  newProject: (name) => {
    set(() => ({
      project: createNewProject(name),
      history: { past: [], future: [] },
      ui: {
        tool: 'select',
        gizmoMode: 'translate',
        fenceDraft: null,
        surfaceDraft: null,
        solarDraft: null,
        measureDraft: null,
        measureOverlay: null,
        lastSavedProjectId: null,
        interacting: false,
        viewportTheme: 'light',
        orbitTarget: 'world',
        cameraRig: 'planner',
        loadPanelRequested: false,
        fenceDrawShowTexture: true,
      },
    }))
  },

  resetScene: () => {
    commit(get, set)
    const { project, ui } = get()
    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: Date.now() },
        objects: {},
        selection: { selectedIds: [] },
      },
      ui: {
        ...ui,
        fenceDraft: null,
        surfaceDraft: null,
        solarDraft: null,
        measureDraft: null,
        measureOverlay: null,
        tool: 'select',
      },
    }))
  },

  setProject: (project) => {
    set(() => ({
      project,
      history: { past: [], future: [] },
      ui: {
        ...get().ui,
        fenceDraft: null,
        surfaceDraft: null,
        solarDraft: null,
        measureDraft: null,
        measureOverlay: null,
        tool: 'select',
      },
    }))
  },

  updateProject: (updater) => {
    commit(get, set)
    const { project } = get()
    const next = updater(project)
    set(() => ({ project: next }))
  },

  undo: () => {
    const { history, project } = get()
    const prev = history.past[history.past.length - 1]
    if (!prev) return
    set(() => ({
      project: cloneProject(prev),
      history: {
        past: history.past.slice(0, -1),
        future: [cloneProject(project), ...history.future],
      },
      ui: {
        ...get().ui,
        fenceDraft: null,
        surfaceDraft: null,
        solarDraft: null,
        measureDraft: null,
        measureOverlay: null,
        tool: 'select',
      },
    }))
  },

  redo: () => {
    const { history, project } = get()
    const next = history.future[0]
    if (!next) return
    set(() => ({
      project: cloneProject(next),
      history: {
        past: [...history.past, cloneProject(project)],
        future: history.future.slice(1),
      },
      ui: {
        ...get().ui,
        fenceDraft: null,
        surfaceDraft: null,
        solarDraft: null,
        measureDraft: null,
        measureOverlay: null,
        tool: 'select',
      },
    }))
  },

  setTool: (tool) =>
    set((s) => {
      const prev = s.ui.tool
      const enterMeasure = tool === 'measureDraw' && prev !== 'measureDraw'
      const leaveMeasure = tool !== 'measureDraw' && prev === 'measureDraw'
      return {
        ui: {
          ...s.ui,
          tool,
          fenceDraft: tool === 'fenceDraw' ? (s.ui.fenceDraft ?? emptyPolygonDraft()) : null,
          surfaceDraft: tool === 'surfaceDraw' ? (s.ui.surfaceDraft ?? emptyPolygonDraft()) : null,
          solarDraft: tool === 'solarDraw' ? (s.ui.solarDraft ?? emptyPolygonDraft()) : null,
          measureDraft:
            tool === 'measureDraw'
              ? enterMeasure
                ? emptyPolygonDraft()
                : (s.ui.measureDraft ?? emptyPolygonDraft())
              : null,
          measureOverlay: tool === 'measureDraw' ? s.ui.measureOverlay : leaveMeasure ? null : s.ui.measureOverlay,
        },
      }
    }),
  setGizmoMode: (mode) => set((s) => ({ ui: { ...s.ui, gizmoMode: mode } })),

  setFenceDrawShowTexture: (show) => set((s) => ({ ui: { ...s.ui, fenceDrawShowTexture: show } })),

  clearFenceDraft: () => set((s) => ({ ui: { ...s.ui, fenceDraft: null } })),

  clearSurfaceDraft: () => set((s) => ({ ui: { ...s.ui, surfaceDraft: null } })),

  clearSolarDraft: () => set((s) => ({ ui: { ...s.ui, solarDraft: null } })),

  setFenceDraftPreview: (xz) => {
    const { ui, project } = get()
    if (ui.tool !== 'fenceDraw') return
    const draft = ui.fenceDraft ?? { points: [], closed: false, preview: null }
    const g = project.grid
    const next =
      xz === null
        ? null
        : resolveFenceVertexXZ(xz[0], xz[1], g.sizeMeters, g.snapEnabled)
    const prev = draft.preview
    if (next !== null && prev !== null && next[0] === prev[0] && next[1] === prev[1]) return
    if (next === null && prev === null) return
    set((s) => ({ ui: { ...s.ui, fenceDraft: { ...draft, preview: next } } }))
  },

  addFencePoint: (x, z) => {
    const { ui, project } = get()
    if (ui.tool !== 'fenceDraw') return
    const draft = ui.fenceDraft ?? { points: [], closed: false, preview: null }
    const g = project.grid
    const [sx, sz] = resolveFenceVertexXZ(x, z, g.sizeMeters, g.snapEnabled)
    set((s) => ({
      ui: { ...s.ui, fenceDraft: { ...draft, points: [...draft.points, [sx, sz]], preview: [sx, sz] } },
    }))
  },

  finishFence: (opts) => {
    const { ui, project } = get()
    const draft = ui.fenceDraft
    if (!draft || draft.points.length < 2) return
    const closed = opts?.closed ?? draft.closed
    // Require closed loop unless explicitly forced (RMB quick-finish).
    if (!opts?.force && !closed) return
    commit(get, set)
    const now = Date.now()
    const id = createId('obj')

    // Center pivot: store control points relative to fence transform position.
    const pts = draft.points
    const n = pts.length
    let cx = 0
    let cz = 0
    for (const [x, z] of pts) {
      cx += x
      cz += z
    }
    cx /= n
    cz /= n
    const relPoints = pts.map(([x, z]) => [x - cx, z - cz] as [number, number])

    const fenceObj: PlacedObject = {
      id,
      kind: 'fence',
      name: 'Fence',
      transform: { position: [cx, 0, cz], rotation: [0, 0, 0], scale: [1, 1, 1] },
      semantic: { classType: 'fence' },
      fence: {
        path: { points: relPoints, closed },
        heightM: 2.4,
        thicknessM: 0.08,
        color: '#9ca3af',
        showTexture: ui.fenceDrawShowTexture,
      },
    } as PlacedObject

    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: now },
        objects: { ...project.objects, [id]: fenceObj },
        selection: { selectedIds: [id] },
      },
      ui: { ...ui, fenceDraft: null, tool: 'select' },
    }))
  },

  setSurfaceDraftPreview: (xz) => {
    const { ui, project } = get()
    if (ui.tool !== 'surfaceDraw') return
    const draft = ui.surfaceDraft ?? emptyPolygonDraft()
    const g = project.grid
    const next =
      xz === null
        ? null
        : resolveFenceVertexXZ(xz[0], xz[1], g.sizeMeters, g.snapEnabled)
    const prev = draft.preview
    if (next !== null && prev !== null && next[0] === prev[0] && next[1] === prev[1]) return
    if (next === null && prev === null) return
    set((s) => ({ ui: { ...s.ui, surfaceDraft: { ...draft, preview: next } } }))
  },

  addSurfacePoint: (x, z) => {
    const { ui, project } = get()
    if (ui.tool !== 'surfaceDraw') return
    const draft = ui.surfaceDraft ?? emptyPolygonDraft()
    const g = project.grid
    const [sx, sz] = resolveFenceVertexXZ(x, z, g.sizeMeters, g.snapEnabled)
    set((s) => ({
      ui: { ...s.ui, surfaceDraft: { ...draft, points: [...draft.points, [sx, sz]], preview: [sx, sz] } },
    }))
  },

  finishSurface: (opts) => {
    const { ui, project } = get()
    const draft = ui.surfaceDraft
    if (!draft || draft.points.length < 3) return
    const closed = opts?.closed ?? draft.closed
    if (!opts?.force && !closed) return
    commit(get, set)
    const now = Date.now()
    const id = createId('obj')
    const pts = draft.points
    const n = pts.length
    let cx = 0
    let cz = 0
    for (const [x, z] of pts) {
      cx += x
      cz += z
    }
    cx /= n
    cz /= n
    const relPoints = pts.map(([x, z]) => [x - cx, z - cz] as [number, number])

    const surfaceObj: PlacedObject = {
      id,
      kind: 'surface',
      name: 'Surface',
      transform: { position: [cx, 0, cz], rotation: [0, 0, 0], scale: [1, 1, 1] },
      semantic: { classType: 'surface', tags: ['terrain'] },
      surface: {
        path: { points: relPoints, closed: true },
        extrudeDepthM: 0,
        color: '#4ade80',
        opacity: 0.38,
        showScatterFoliage: true,
        scatter: {
          spacingM: 1.5,
          positionJitterM: 0.4,
          foliageMix: 0.55,
        },
        scatteredObjectIds: [],
        scatterInstances: [],
      },
    } as PlacedObject

    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: now },
        objects: { ...project.objects, [id]: surfaceObj },
        selection: { selectedIds: [id] },
      },
      ui: { ...ui, surfaceDraft: null, tool: 'select' },
    }))
  },

  setSolarDraftPreview: (xz) => {
    const { ui, project } = get()
    if (ui.tool !== 'solarDraw') return
    const draft = ui.solarDraft ?? emptyPolygonDraft()
    const g = project.grid
    const next =
      xz === null
        ? null
        : resolveFenceVertexXZ(xz[0], xz[1], g.sizeMeters, g.snapEnabled)
    const prev = draft.preview
    if (next !== null && prev !== null && next[0] === prev[0] && next[1] === prev[1]) return
    if (next === null && prev === null) return
    set((s) => ({ ui: { ...s.ui, solarDraft: { ...draft, preview: next } } }))
  },

  addSolarPoint: (x, z) => {
    const { ui, project } = get()
    if (ui.tool !== 'solarDraw') return
    const draft = ui.solarDraft ?? emptyPolygonDraft()
    const g = project.grid
    const [sx, sz] = resolveFenceVertexXZ(x, z, g.sizeMeters, g.snapEnabled)
    set((s) => ({
      ui: { ...s.ui, solarDraft: { ...draft, points: [...draft.points, [sx, sz]], preview: [sx, sz] } },
    }))
  },

  finishSolarArea: (opts) => {
    const { ui, project } = get()
    const draft = ui.solarDraft
    if (!draft || draft.points.length < 3) return
    const closed = opts?.closed ?? draft.closed
    if (!opts?.force && !closed) return
    commit(get, set)
    const now = Date.now()
    const id = createId('obj')
    const pts = draft.points
    const n = pts.length
    let cx = 0
    let cz = 0
    for (const [x, z] of pts) {
      cx += x
      cz += z
    }
    cx /= n
    cz /= n
    const relPoints = pts.map(([x, z]) => [x - cx, z - cz] as [number, number])

    const template = createSolarArrayObject([cx, 0, cz])
    if (template.kind !== 'solarArray') return

    const solarObj: PlacedObject = {
      ...template,
      id,
      name: 'Solar Array',
      transform: { position: [cx, 0, cz], rotation: [0, 0, 0], scale: [1, 1, 1] },
      solar: {
        ...template.solar,
        footprint: { points: relPoints, closed: true },
      },
    }

    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: now },
        objects: { ...project.objects, [id]: solarObj },
        selection: { selectedIds: [id] },
      },
      ui: { ...ui, solarDraft: null, tool: 'select' },
    }))
  },

  setMeasureDraftPreview: (xz) => {
    const { ui, project } = get()
    if (ui.tool !== 'measureDraw') return
    const draft = ui.measureDraft ?? emptyPolygonDraft()
    const g = project.grid
    const next =
      xz === null ? null : resolveFenceVertexXZ(xz[0], xz[1], g.sizeMeters, g.snapEnabled)
    const prev = draft.preview
    if (next !== null && prev !== null && next[0] === prev[0] && next[1] === prev[1]) return
    if (next === null && prev === null) return
    set((s) => ({ ui: { ...s.ui, measureDraft: { ...draft, preview: next } } }))
  },

  addMeasurePoint: (x, z) => {
    const { ui, project } = get()
    if (ui.tool !== 'measureDraw') return
    const g = project.grid
    const [sx, sz] = resolveFenceVertexXZ(x, z, g.sizeMeters, g.snapEnabled)
    set((s) => {
      if (s.ui.tool !== 'measureDraw') return {}
      const prevDraft = s.ui.measureDraft ?? emptyPolygonDraft()
      const clearOverlay = s.ui.measureOverlay !== null && prevDraft.points.length === 0
      return {
        ui: {
          ...s.ui,
          measureOverlay: clearOverlay ? null : s.ui.measureOverlay,
          measureDraft: {
            ...prevDraft,
            points: [...prevDraft.points, [sx, sz]],
            preview: [sx, sz],
          },
        },
      }
    })
  },

  finishMeasure: (opts) => {
    const { ui } = get()
    const draft = ui.measureDraft
    if (!draft) return
    const closed = opts?.closed ?? false
    const minPts = closed ? 3 : 2
    if (draft.points.length < minPts) return
    if (!opts?.force && !closed) return

    const pts = draft.points.map(([px, pz]) => [px, pz] as [number, number])
    const pathLengthM = polylineLengthM(pts, closed)
    const areaHa = closed && pts.length >= 3 ? polygonAreaHectares(pts) : null

    set((s) => ({
      ui: {
        ...s.ui,
        measureDraft: null,
        measureOverlay: {
          points: pts,
          closed,
          pathLengthM,
          areaHa,
        },
      },
    }))
  },

  clearMeasureDraft: () =>
    set((s) => ({ ui: { ...s.ui, measureDraft: null, measureOverlay: null } })),

  scatterFoliageForSurface: (surfaceId) => {
    const { project } = get()
    const surface = project.objects[surfaceId]
    if (!surface || surface.kind !== 'surface') return
    commit(get, set)
    const [cx, , cz] = surface.transform.position
    const rel = surface.surface.path.points
    const worldRing = rel.map(([lx, lz]) => [lx + cx, lz + cz] as [number, number])
    const { spacingM, positionJitterM, foliageMix } = surface.surface.scatter
    const samples = generateScatterXZSamples(worldRing, spacingM, positionJitterM)
    const nextObjects = { ...project.objects }
    for (const oid of surface.surface.scatteredObjectIds ?? []) {
      delete nextObjects[oid]
    }
    const staleScatterIds = (Object.keys(nextObjects) as Id[]).filter(
      (id) => nextObjects[id]?.scatteredFromSurfaceId === surfaceId,
    )
    for (const id of staleScatterIds) delete nextObjects[id]
    /** Bush sphere radius — must match `createBushObject` and instanced bush mesh. */
    const scatterBushRadiusM = 0.8
    const scatterInstances: SurfaceScatterInstance[] = []
    for (const [wx, wz] of samples) {
      const useTree = Math.random() < foliageMix
      const lx = wx - cx
      const lz = wz - cz
      // Surface local space: ground at y=0. Tree instanced mesh has trunk base at y=0. Bush sphere sits on ground with center at y=radius.
      const ly = useTree ? 0 : scatterBushRadiusM
      scatterInstances.push({
        kind: useTree ? 'tree' : 'bush',
        position: [lx, ly, lz],
        rotationY: Math.random() * Math.PI * 2,
      })
    }
    const updatedSurface: PlacedObject = {
      ...surface,
      surface: {
        ...surface.surface,
        scatterInstances,
        scatteredObjectIds: [],
      },
    }
    nextObjects[surfaceId] = updatedSurface
    const now = Date.now()
    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: now },
        objects: nextObjects,
      },
    }))
  },

  selectOnly: (id) => {
    set((s) => ({
      project: {
        ...s.project,
        selection: { selectedIds: id ? [id] : [] },
      },
    }))
  },

  toggleSelection: (id) => {
    set((s) => {
      const selected = new Set(s.project.selection.selectedIds)
      if (selected.has(id)) selected.delete(id)
      else selected.add(id)
      return { project: { ...s.project, selection: { selectedIds: Array.from(selected) } } }
    })
  },

  addToSelection: (id) =>
    set((s) => {
      if (s.project.selection.selectedIds.includes(id)) return {}
      return {
        project: {
          ...s.project,
          selection: { selectedIds: [...s.project.selection.selectedIds, id] },
        },
      }
    }),

  removeFromSelection: (id) =>
    set((s) => ({
      project: {
        ...s.project,
        selection: { selectedIds: s.project.selection.selectedIds.filter((x) => x !== id) },
      },
    })),

  clearSelection: () => set((s) => ({ project: { ...s.project, selection: { selectedIds: [] } } })),

  setSelection: (ids) => set((s) => ({ project: { ...s.project, selection: { selectedIds: ids } } })),

  addObject: (obj, opts) => {
    const commitFirst = opts?.commit ?? true
    if (commitFirst) commit(get, set)
    const now = Date.now()
    const { project } = get()
    const next = {
      ...project,
      meta: { ...project.meta, updatedAt: now },
      objects: { ...project.objects, [obj.id]: obj },
      selection: { selectedIds: opts?.select === false ? project.selection.selectedIds : [obj.id] },
    }
    set(() => ({ project: next }))
  },

  deleteSelected: () => {
    const { project } = get()
    const ids = project.selection.selectedIds
    if (ids.length === 0) return
    commit(get, set)
    const extra = new Set<Id>()
    for (const id of ids) {
      const o = project.objects[id]
      if (o?.kind === 'surface') {
        for (const sid of o.surface.scatteredObjectIds ?? []) extra.add(sid)
      }
    }
    for (const id of ids) {
      const o = project.objects[id]
      if (o?.scatteredFromSurfaceId) extra.add(id)
    }
    const all = new Set([...ids, ...extra])
    const nextObjects = { ...project.objects }
    for (const id of all) delete nextObjects[id]
    set(() => ({
      project: { ...project, objects: nextObjects, selection: { selectedIds: [] }, meta: { ...project.meta, updatedAt: Date.now() } },
    }))
  },

  duplicateSelected: (opts) => {
    const { project } = get()
    const ids = project.selection.selectedIds
    if (ids.length === 0) return
    commit(get, set)
    const clones: Record<Id, PlacedObject> = {}
    const newIds: Id[] = []
    const g = project.grid.sizeMeters
    let objectsForNaming: Record<Id, PlacedObject> = { ...project.objects }
    for (const id of ids) {
      const original = project.objects[id]
      if (!original) continue
      const newId = createId('obj')
      newIds.push(newId)
      const o = cloneProject({ ...project, objects: { [id]: original } }).objects[id]
      const pos = opts?.inPlace
        ? o.transform.position
        : ([o.transform.position[0] + g, o.transform.position[1], o.transform.position[2] + g] as const)
      const displayName = allocateDuplicateDisplayName(objectsForNaming, o.name)
      const moved = {
        ...o,
        id: newId,
        name: displayName,
        transform: { ...o.transform, position: [...pos] as typeof o.transform.position },
      } as PlacedObject
      if (moved.kind === 'surface') {
        const src = o as Extract<PlacedObject, { kind: 'surface' }>
        moved.surface = {
          ...moved.surface,
          scatteredObjectIds: [],
          scatterInstances: (src.surface.scatterInstances ?? []).map((it) => ({
            ...it,
            position: [...it.position] as typeof it.position,
          })),
        }
      }
      clones[newId] = moved
      objectsForNaming = { ...objectsForNaming, [newId]: moved }
    }
    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: Date.now() },
        objects: { ...project.objects, ...clones },
        // In-place duplicate: select clones only so the gizmo keeps one target; original stays put.
        selection: { selectedIds: newIds },
      },
    }))
  },

  upsertAsset: (assetId, asset, opts) => {
    if (opts?.commit ?? true) commit(get, set)
    const { project } = get()
    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: Date.now() },
        assets: { ...project.assets, [assetId]: asset },
      },
    }))
  },

  pushUndoSnapshot: () => {
    commit(get, set)
  },

  updateObject: (id, updater, opts) => {
    const { project } = get()
    const current = project.objects[id]
    if (!current) return
    if (opts?.commit !== false) commit(get, set)
    const updated = updater(current)
    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: Date.now() },
        objects: { ...project.objects, [id]: updated },
      },
    }))
  },

  updateObjectTransform: (id, partial, opts) => {
    const { project } = get()
    const current = project.objects[id]
    if (!current) return
    if (opts?.commit !== false) commit(get, set)
    const t = { ...current.transform, ...partial }
    // Properties panel and spinners need exact values; snapping is for gizmo/drop placement.
    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: Date.now() },
        objects: { ...project.objects, [id]: { ...current, transform: t } },
      },
    }))
  },

  beginInteraction: (opts) => {
    if (get().ui.interacting) return
    if (!opts?.skipCommit) commit(get, set)
    set((s) => ({ ui: { ...s.ui, interacting: true } }))
  },

  endInteraction: () => set((s) => ({ ui: { ...s.ui, interacting: false } })),

  setObjectTransformLive: (id, transform) => {
    const { project } = get()
    const current = project.objects[id]
    if (!current) return
    const snapped = get().applySnappingToTransform(transform)
    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: Date.now() },
        objects: { ...project.objects, [id]: { ...current, transform: snapped } },
      },
    }))
  },

  setObjectsTransformsLive: (updates) => {
    const { project } = get()
    const nextObjects = { ...project.objects }
    let touched = false
    for (const id of Object.keys(updates) as Id[]) {
      const t = updates[id]
      if (!t) continue
      const current = nextObjects[id]
      if (!current) continue
      const snapped = get().applySnappingToTransform(t)
      nextObjects[id] = { ...current, transform: snapped }
      touched = true
    }
    if (!touched) return
    set(() => ({
      project: {
        ...project,
        meta: { ...project.meta, updatedAt: Date.now() },
        objects: nextObjects,
      },
    }))
  },

  applySnappingToTransform: (t) => {
    const { project } = get()
    if (!project.grid.snapEnabled) return t
    return {
      ...t,
      position: snapPositionXZ(t.position, project.grid.sizeMeters),
      rotation: snapRotationY(t.rotation, project.grid.snapRotationDeg),
    }
  },
}))

