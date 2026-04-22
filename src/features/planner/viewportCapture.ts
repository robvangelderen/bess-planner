export type ViewportSnapshotFormat = 'png' | 'jpeg'

export type ViewportSnapshotFn = (format: ViewportSnapshotFormat) => string

/** Registered from inside R3F `<Canvas>`; used by DOM UI to grab the current frame. */
export const viewportCaptureApi: {
  snapshot: ViewportSnapshotFn | null
  register(fn: ViewportSnapshotFn): void
  unregister(): void
} = {
  snapshot: null,
  register(fn) {
    this.snapshot = fn
  },
  unregister() {
    this.snapshot = null
  },
}
