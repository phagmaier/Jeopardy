import { useEffect, useState } from 'react'

export function useSecondsLeft(endsAt: number): number {
  const [seconds, setSeconds] = useState(() => Math.ceil((endsAt - Date.now()) / 1000))

  useEffect(() => {
    let timeout: number
    const tick = () => {
      const remaining = endsAt - Date.now()
      const next = Math.ceil(remaining / 1000)
      setSeconds(next)
      if (next > 0) timeout = window.setTimeout(tick, remaining - (next - 1) * 1000)
    }
    tick()
    return () => clearTimeout(timeout)
  }, [endsAt])

  return seconds
}
