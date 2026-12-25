import { useSecondsLeft } from './useSecondsLeft.ts'

type Props = { endsAt: number; from: number; overtime?: string | undefined }

export function Countdown({ endsAt, from, overtime }: Props) {
  const seconds = Math.min(from, useSecondsLeft(endsAt))
  if (seconds > 0) return <span className="countdown" role="timer">{seconds}s</span>
  return <span className={overtime ? 'countdown overtime' : 'countdown'} role="timer">{overtime ?? 'Time’s up'}</span>
}
