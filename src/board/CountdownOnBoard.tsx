import { useEffect, useState } from 'react'
import type { Countdown } from '../game/game.ts'

const TICK_MS = 100

export function CountdownOnBoard({ countdown }: { countdown: Countdown | undefined }) {
  const [now, setNow] = useState(Date.now)
  const endsAt = countdown?.endsAt

  useEffect(() => {
    if (endsAt === undefined) return
    const tick = () => {
      setNow(Date.now())
      if (Date.now() >= endsAt) clearInterval(timer)
    }
    const timer = setInterval(tick, TICK_MS)
    tick()
    return () => clearInterval(timer)
  }, [endsAt])

  if (!countdown) return null
  const left = Math.min(countdown.seconds, Math.ceil((countdown.endsAt - now) / 1000))
  return <p className="board-countdown">{left > 0 ? `${left} seconds` : 'Time’s up'}</p>
}
