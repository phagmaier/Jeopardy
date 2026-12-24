import { type SubmitEventHandler, useRef, useState } from 'react'
import { money } from '../game/money.ts'

type Props = {
  name?: string
  note?: string
  minimum: number
  maximum: number
  submitLabel: string
  onBet: (amount: number) => boolean
}

export function BetForm({ name, note, minimum, maximum, submitLabel, onBet }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [tooQuick, setTooQuick] = useState(false)

  const placeBet: SubmitEventHandler<HTMLFormElement> = event => {
    event.preventDefault()
    if (!input.current) return
    const isPlaced = onBet(input.current.valueAsNumber)
    setTooQuick(!isPlaced)
    if (isPlaced) input.current?.blur()
  }

  return (
    <form className="panel bet-form" onSubmit={placeBet}>
      {name && <h2>{name}</h2>}
      {note && <p role="status">{note}</p>}
      <label htmlFor="bet">Bet from {money(minimum)} to {money(maximum)}</label>
      <input id="bet" ref={input} type="number" inputMode="numeric" min={minimum} max={maximum} step={1} required autoFocus />
      {tooQuick && <p className="problem" role="alert">That was too quick. Place the bet again.</p>}
      <button className="primary" type="submit">{submitLabel}</button>
    </form>
  )
}
