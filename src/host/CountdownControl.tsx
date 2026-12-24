import type { Countdown } from '../game/game.ts'
import { useSecondsLeft } from '../windows/useSecondsLeft.ts'

type Props = { countdown: Countdown | undefined; seconds: number; onStart: () => void }

export function CountdownControl({ countdown, seconds, onStart }: Props) {
  return (
    <div className="host-countdown">
      <button onClick={onStart}>
        {countdown ? 'Restart' : 'Start'} {seconds}-second countdown
      </button>
      {countdown && <SecondsLeft countdown={countdown} />}
    </div>
  )
}

function SecondsLeft({ countdown }: { countdown: Countdown }) {
  const seconds = useSecondsLeft(countdown)
  return seconds > 0 ? <strong role="timer">{seconds}</strong> : <strong role="status">Time’s up</strong>
}
