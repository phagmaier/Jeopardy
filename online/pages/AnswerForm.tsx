import { type SubmitEventHandler, useEffect, useRef, useState } from 'react'
import { money } from '../../src/game/money.ts'
import { useSecondsLeft } from '../../src/useSecondsLeft.ts'
import { type FinalEntry, MAX_ANSWER_LENGTH, type WrittenAnswer } from '../room/finalEntries.ts'

type Props = {
  entry: FinalEntry
  endsAt: number
  isConnected: boolean
  onAnswer: (answer: WrittenAnswer) => void
}

export function AnswerForm({ entry, endsAt, isConnected, onAnswer }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [unconfirmed, setUnconfirmed] = useState<WrittenAnswer | null>(null)
  if (unconfirmed && unconfirmed.edit === entry.answerEdit) setUnconfirmed(null)
  const isTimeUp = useSecondsLeft(endsAt) <= 0
  const text = unconfirmed?.text ?? entry.answer
  const isIn = entry.isAnswerDone && !unconfirmed
  const write = (written: string, isDone: boolean) => setUnconfirmed({ text: written, isDone, edit: Math.random() })

  useEffect(() => {
    if (isConnected && unconfirmed) onAnswer(unconfirmed)
  }, [isConnected, unconfirmed, onAnswer])

  const finish: SubmitEventHandler<HTMLFormElement> = event => {
    event.preventDefault()
    write(text, true)
    input.current?.blur()
  }

  return (
    <form className="panel bet-form answer-form" onSubmit={finish}>
      {isTimeUp ? (
        <p role="status">
          {entry.answer.trim() ? <>Time’s up. Your answer: <strong>{entry.answer}</strong></> : 'Time’s up. You didn’t type an answer.'}
        </p>
      ) : (
        <>
          <label htmlFor="answer">Your answer</label>
          <input
            id="answer"
            ref={input}
            type="text"
            maxLength={MAX_ANSWER_LENGTH}
            autoComplete="off"
            enterKeyHint="done"
            autoFocus
            value={text}
            onChange={event => write(event.target.value, false)}
          />
          <button className="primary" type="submit">Done</button>
          <p role="status">
            {isIn ? 'Your answer is in. You can still change it.' : 'Whatever you’ve typed counts when time runs out.'}
          </p>
        </>
      )}
      <p>{entry.bet === null ? 'You didn’t bet in time. The host will ask for your bet.' : `Your bet: ${money(entry.bet)}`}</p>
    </form>
  )
}
