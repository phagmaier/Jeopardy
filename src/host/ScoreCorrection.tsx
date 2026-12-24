import { type FormEvent, useRef, useState } from 'react'
import type { Move } from '../game/game.ts'
import { money } from '../game/money.ts'

type Props = { players: string[]; scores: number[]; onMove: (move: Move) => boolean }

export function ScoreCorrection({ players, scores, onMove }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [player, setPlayer] = useState(0)
  const [entry, setEntry] = useState('')
  const [problem, setProblem] = useState('')

  const save = (event: FormEvent) => {
    event.preventDefault()
    const score = Number(entry)
    if (score === scores[player]) setProblem('Enter a different score.')
    else if (onMove({ type: 'correct', player, score })) dialog.current?.close()
    else setProblem('That change was too quick. Save again.')
  }

  return (
    <>
      <button onClick={() => dialog.current?.showModal()}>Correct a score</button>
      <dialog className="panel" ref={dialog} aria-labelledby="correction" onClose={() => { setEntry(''); setProblem('') }}>
        <form onSubmit={save} onChange={() => setProblem('')}>
          <h2 id="correction">Correct a score</h2>
          <label>
            Player or team
            <select value={player} onChange={event => { setPlayer(Number(event.target.value)); setEntry('') }}>
              {players.map((name, index) => (
                <option key={name} value={index}>{name}, {money(scores[index] ?? 0)}</option>
              ))}
            </select>
          </label>
          <label>
            New score
            <input
              type="number"
              step={1}
              min={Number.MIN_SAFE_INTEGER}
              max={Number.MAX_SAFE_INTEGER}
              required
              value={entry}
              onChange={event => setEntry(event.target.value)}
            />
          </label>
          {problem && <p className="problem" role="alert">{problem}</p>}
          <div className="actions">
            <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="submit" className="primary">Save score</button>
          </div>
        </form>
      </dialog>
    </>
  )
}
