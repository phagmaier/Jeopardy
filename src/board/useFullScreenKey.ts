import { useEffect } from 'react'

export function useFullScreenKey() {
  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (event.repeat || event.key.toLowerCase() !== 'f' || event.ctrlKey || event.metaKey || event.altKey) return
      if (document.fullscreenElement) void document.exitFullscreen()
      else void document.documentElement.requestFullscreen()
    }
    addEventListener('keydown', toggle)
    return () => removeEventListener('keydown', toggle)
  }, [])
}
