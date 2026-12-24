import { type SubmitEventHandler, useRef, useState } from 'react'
import { placeholderBoard } from '../clues/placeholderBoard.ts'
import { MIN_BET, type OpenClue, type Step } from '../game/game.ts'
import { money } from '../game/money.ts'

type Props = { open: OpenClue; picker: string; maximum: number; onStep: (step: Step) => boolean }

export function DailyDoubleBet({ open, picker, maximum, onStep }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [tooQuick, setTooQuick] = useState(false)

  const placeBet: SubmitEventHandler<HTMLFormElement> = event => {
    event.preventDefault()
    if (input.current && !onStep({ type: 'bet', amount: input.current.valueAsNumber })) setTooQuick(true)
  }

  return (
    <div className="host-clue">
      <section className="panel prompt">
        <h1>Daily Double</h1>
        <p className="host-clue-text">{placeholderBoard[open.board][open.category]?.title}</p>
        <div className="answer">Only {picker} answers.</div>
      </section>
      <form className="panel bet-form" onSubmit={placeBet}>
        <label htmlFor="bet">Bet from {money(MIN_BET)} to {money(maximum)}</label>
        <input id="bet" ref={input} type="number" min={MIN_BET} max={maximum} step={1} required autoFocus />
        {tooQuick && <p className="problem" role="alert">That was too quick. Place the bet again.</p>}
        <button className="primary" type="submit">Place bet and show the clue</button>
      </form>
    </div>
  )
}
