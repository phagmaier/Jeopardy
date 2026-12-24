import { useEffect, useState } from 'react'

export function Countdown({ endsAt }: { endsAt: number }) {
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

  return <span className="countdown" role="timer">{seconds > 0 ? `${seconds}s` : 'Time’s up'}</span>
}
