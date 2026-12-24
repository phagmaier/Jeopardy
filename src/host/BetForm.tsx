import { type FormEvent, type RefObject, useRef, useState } from 'react'
import { money } from '../game/money.ts'

type Action = { label: string; className: string; onBet: (amount: number) => void }

type Props = {
  name: string
  min: number
  max: number
  input: RefObject<HTMLInputElement | null>
  actions: Action[]
}

export function BetForm({ name, min, max, input, actions }: Props) {
  const [entry, setEntry] = useState('')
  const form = useRef<HTMLFormElement>(null)

  const take = ({ onBet }: Action) => {
    if (form.current?.reportValidity()) onBet(Number(entry))
  }
  const takeOnlyAction = (event: FormEvent) => {
    event.preventDefault()
    if (actions.length === 1) actions.forEach(take)
  }

  return (
    <form ref={form} className="host-bet" onSubmit={takeOnlyAction} noValidate>
      <label>
        {name}’s bet, {money(min)} to {money(max)}
        <input
          ref={input}
          type="number"
          required
          min={min}
          max={max}
          step={1}
          autoComplete="off"
          value={entry}
          onChange={event => setEntry(event.target.value)}
        />
      </label>
      {actions.map(action => (
        <button key={action.label} type="button" className={action.className} onClick={() => take(action)}>
          {action.label}
        </button>
      ))}
    </form>
  )
}
