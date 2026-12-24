import { useEffect, useState } from 'react'
import type { Countdown } from '../game/game.ts'

const TICK_MS = 100

const secondsLeft = ({ seconds, endsAt }: Countdown) =>
  Math.min(seconds, Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)))

export function useSecondsLeft(countdown: Countdown) {
  const [, setTick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => {
      setTick(tick => tick + 1)
      if (secondsLeft(countdown) === 0) clearInterval(timer)
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [countdown])
  return secondsLeft(countdown)
}
