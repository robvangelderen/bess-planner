import { useEffect, useRef } from 'react'

/** Tracks whether Shift is held (TransformControls mouseDown events do not include shiftKey). */
export function useShiftHeld() {
  const shiftRef = useRef(false)

  useEffect(() => {
    const sync = (e: KeyboardEvent | PointerEvent | MouseEvent) => {
      shiftRef.current = e.shiftKey
    }
    window.addEventListener('keydown', sync)
    window.addEventListener('keyup', sync)
    window.addEventListener('pointerdown', sync, true)
    window.addEventListener('pointerup', sync, true)
    window.addEventListener('pointermove', sync, true)
    return () => {
      window.removeEventListener('keydown', sync)
      window.removeEventListener('keyup', sync)
      window.removeEventListener('pointerdown', sync, true)
      window.removeEventListener('pointerup', sync, true)
      window.removeEventListener('pointermove', sync, true)
    }
  }, [])

  return shiftRef
}
