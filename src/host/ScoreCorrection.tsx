import { type FormEvent, useState } from 'react'
import type { Step } from '../game/game.ts'
import { money } from '../game/money.ts'

type Props = { players: string[]; scores: number[]; onStep: (step: Step) => void }

export function ScoreCorrection({ players, scores, onStep }: Props) {
  const [player, setPlayer] = useState(0)
  const [entry, setEntry] = useState('')

  const save = (event: FormEvent) => {
    event.preventDefault()
    onStep({ type: 'correct', player, score: Number(entry) })
    setEntry('')
  }

  return (
    <details>
      <summary>Correct a score</summary>
      <form onSubmit={save}>
        <select aria-label="Name to correct" value={player} onChange={event => setPlayer(Number(event.target.value))}>
          {players.map((name, index) => (
            <option key={name} value={index}>
              {name}, {money(scores[index] ?? 0)}
            </option>
          ))}
        </select>
        <input
          type="number"
          step={1}
          required
          aria-label="New score"
          placeholder="New score"
          value={entry}
          onChange={event => setEntry(event.target.value)}
        />
        <button type="submit">Save score</button>
      </form>
    </details>
  )
}
