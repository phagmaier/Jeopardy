import { useSecondsLeft } from './useSecondsLeft.ts'

export function Countdown({ endsAt }: { endsAt: number }) {
  const seconds = useSecondsLeft(endsAt)
  return <span className="countdown" role="timer">{seconds > 0 ? `${seconds}s` : 'Time’s up'}</span>
}
