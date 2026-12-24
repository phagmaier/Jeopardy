import type { Countdown } from '../game/game.ts'
import { useSecondsLeft } from '../windows/useSecondsLeft.ts'

export function CountdownOnBoard({ countdown }: { countdown: Countdown | undefined }) {
  return countdown ? <TimeLeft countdown={countdown} /> : null
}

function TimeLeft({ countdown }: { countdown: Countdown }) {
  const seconds = useSecondsLeft(countdown)
  return <p className="board-countdown">{seconds > 0 ? `${seconds} seconds` : 'Time’s up'}</p>
}
