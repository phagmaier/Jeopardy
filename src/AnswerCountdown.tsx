import { useSecondsLeft } from './useSecondsLeft.ts'

export function AnswerCountdown({ answerAt }: { answerAt: number }) {
  const seconds = Math.max(1, useSecondsLeft(answerAt))
  return <span className="countdown" role="timer">Answer in {seconds}</span>
}
