import { useEffect } from 'react'
import { useAppStore } from '@/store/store'

export function usePlannerShortcuts() {
  const undo = useAppStore((s) => s.undo)
  const redo = useAppStore((s) => s.redo)
  const deleteSelected = useAppStore((s) => s.deleteSelected)
  const duplicateSelected = useAppStore((s) => s.duplicateSelected)
  const setTool = useAppStore((s) => s.setTool)
  const finishFence = useAppStore((s) => s.finishFence)
  const finishSurface = useAppStore((s) => s.finishSurface)
  const finishSolarArea = useAppStore((s) => s.finishSolarArea)
  const clearFenceDraft = useAppStore((s) => s.clearFenceDraft)
  const clearSurfaceDraft = useAppStore((s) => s.clearSurfaceDraft)
  const clearSolarDraft = useAppStore((s) => s.clearSolarDraft)
  const clearMeasureDraft = useAppStore((s) => s.clearMeasureDraft)
  const finishMeasure = useAppStore((s) => s.finishMeasure)
  const setGizmoMode = useAppStore((s) => s.setGizmoMode)
  const tool = useAppStore((s) => s.ui.tool)
  const fenceDraftPoints = useAppStore((s) => s.ui.fenceDraft?.points.length ?? 0)
  const surfaceDraftPoints = useAppStore((s) => s.ui.surfaceDraft?.points.length ?? 0)
  const solarDraftPoints = useAppStore((s) => s.ui.solarDraft?.points.length ?? 0)
  const measureDraftPoints = useAppStore((s) => s.ui.measureDraft?.points.length ?? 0)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      const meta = e.metaKey || e.ctrlKey
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (meta && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
        return
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelected()
        return
      }
      if (meta && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        duplicateSelected()
        return
      }
      if (e.key === 'Escape') {
        setTool('select')
        clearFenceDraft()
        clearSurfaceDraft()
        clearSolarDraft()
        clearMeasureDraft()
        return
      }
      if (e.key === 'Enter') {
        if (tool === 'fenceDraw' && fenceDraftPoints >= 2) finishFence({ closed: true, force: true })
        if (tool === 'surfaceDraw' && surfaceDraftPoints >= 3) finishSurface({ closed: true, force: true })
        if (tool === 'solarDraw' && solarDraftPoints >= 3) finishSolarArea({ closed: true, force: true })
        if (tool === 'measureDraw' && measureDraftPoints >= 3) finishMeasure({ closed: true, force: true })
        return
      }
      if (e.key.toLowerCase() === 'f') {
        setTool('fenceDraw')
        return
      }
      if (e.key.toLowerCase() === 's' && !meta) {
        setTool('surfaceDraw')
        return
      }
      if (e.key.toLowerCase() === 'p' && !meta) {
        setTool('solarDraw')
        return
      }
      if (e.key.toLowerCase() === 'm' && !meta) {
        if (tool === 'measureDraw') setTool('select')
        else setTool('measureDraw')
        return
      }
      if (e.key.toLowerCase() === 'v') {
        setTool('select')
        return
      }
      if (e.key.toLowerCase() === 'g') setGizmoMode('translate')
      if (e.key.toLowerCase() === 'r') setGizmoMode('rotate')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    undo,
    redo,
    deleteSelected,
    duplicateSelected,
    setTool,
    finishFence,
    finishSurface,
    finishSolarArea,
    clearFenceDraft,
    clearSurfaceDraft,
    clearSolarDraft,
    clearMeasureDraft,
    finishMeasure,
    setGizmoMode,
    tool,
    fenceDraftPoints,
    surfaceDraftPoints,
    solarDraftPoints,
    measureDraftPoints,
  ])
}

