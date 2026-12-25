import { type RefObject, useEffect } from 'react'

export function useFocusWhenLost(target: RefObject<HTMLElement | null>, step: number, isTargetWaiting = false) {
  useEffect(() => {
    const focused = document.activeElement
    const isLost = !focused || focused === document.body || focused.matches(':disabled')
    if (isLost) target.current?.focus()
  }, [target, step, isTargetWaiting])
}
