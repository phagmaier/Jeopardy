import { useSecondsLeft } from './useSecondsLeft.ts'

export function Countdown({ endsAt, from }: { endsAt: number; from: number }) {
  const seconds = Math.min(from, useSecondsLeft(endsAt))
  return <span className="countdown" role="timer">{seconds > 0 ? `${seconds}s` : 'Time’s up'}</span>
}
