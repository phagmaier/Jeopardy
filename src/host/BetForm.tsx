import { type SubmitEventHandler, useRef, useState } from 'react'
import type { Step } from '../game/game.ts'
import { money } from '../game/money.ts'

type Props = { name?: string; minimum: number; maximum: number; onStep: (step: Step) => boolean }

export function BetForm({ name, minimum, maximum, onStep }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [tooQuick, setTooQuick] = useState(false)

  const placeBet: SubmitEventHandler<HTMLFormElement> = event => {
    event.preventDefault()
    if (input.current && !onStep({ type: 'bet', amount: input.current.valueAsNumber })) setTooQuick(true)
  }

  return (
    <form className="panel bet-form" onSubmit={placeBet}>
      {name && <h2>{name}</h2>}
      <label htmlFor="bet">Bet from {money(minimum)} to {money(maximum)}</label>
      <input id="bet" ref={input} type="number" min={minimum} max={maximum} step={1} required autoFocus />
      {tooQuick && <p className="problem" role="alert">That was too quick. Place the bet again.</p>}
      <button className="primary" type="submit">{name ? 'Record bet' : 'Place bet and show the clue'}</button>
    </form>
  )
}
