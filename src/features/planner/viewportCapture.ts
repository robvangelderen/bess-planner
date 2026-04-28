import type { AiGeometryPassBundle } from '@/features/planner/aiPasses/captureAiGeometryPasses'

export type { AiGeometryPassBundle }

export type ViewportSnapshotFormat = 'png' | 'jpeg'

export type ViewportSnapshotFn = (format: ViewportSnapshotFormat) => string

/** Extra orbit yaw shots (degrees) for AI / analysis; each is temporary ± from the current view. */
export type ViewportSnapshotWithReferencesFn = (
  format: ViewportSnapshotFormat,
  referenceYawDegrees?: number[],
) => string[]

export type ViewportCaptureHandlers = {
  snapshot: ViewportSnapshotFn
  snapshotWithReferenceYaws?: ViewportSnapshotWithReferencesFn
  /** Depth, object-ID, mask, normals — same camera as beauty; excludes drafts / gizmo. */
  captureAiGeometryPasses?: (format: ViewportSnapshotFormat) => AiGeometryPassBundle
}

/** Default reference orbit steps for multi-shot AI renders (current view + these yaws). */
export const DEFAULT_AI_RENDER_REFERENCE_YAWS_DEG = [22, -22] as const

/** Registered from inside R3F `<Canvas>`; used by DOM UI to grab the current frame. */
export const viewportCaptureApi: {
  snapshot: ViewportSnapshotFn | null
  snapshotWithReferenceYaws: ViewportSnapshotWithReferencesFn | null
  captureAiGeometryPasses: ViewportCaptureHandlers['captureAiGeometryPasses'] | null
  register(h: ViewportCaptureHandlers): void
  unregister(): void
} = {
  snapshot: null,
  snapshotWithReferenceYaws: null,
  captureAiGeometryPasses: null,
  register(h) {
    this.snapshot = h.snapshot
    this.snapshotWithReferenceYaws = h.snapshotWithReferenceYaws ?? null
    this.captureAiGeometryPasses = h.captureAiGeometryPasses ?? null
  },
  unregister() {
    this.snapshot = null
    this.snapshotWithReferenceYaws = null
    this.captureAiGeometryPasses = null
  },
}
