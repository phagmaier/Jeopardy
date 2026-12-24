import { type FormEvent, useState } from 'react'
import { type Game, MAX_PLAYERS, MIN_PLAYERS } from '../game/game.ts'
import { MAX_NAME_LENGTH, createGame } from '../game/setup.ts'

export function SetupForm({ onStart }: { onStart: (game: Game) => void }) {
  const [entries, setEntries] = useState(() => Array.from({ length: MAX_PLAYERS }, () => ''))
  const [starter, setStarter] = useState(0)
  const [problem, setProblem] = useState<string | null>(null)

  const rename = (entry: number, name: string) =>
    setEntries(entries.map((current, index) => (index === entry ? name : current)))

  const start = (event: FormEvent) => {
    event.preventDefault()
    const result = createGame(entries, starter)
    if ('game' in result) onStart(result.game)
    else setProblem(result.problem)
  }

  return (
    <main>
      <form className="setup" onSubmit={start}>
        <h1>Who’s playing?</h1>
        <p>
          Enter {MIN_PLAYERS} to {MAX_PLAYERS} people or teams, and pick who starts.
        </p>
        {entries.map((name, entry) => (
          <div key={entry} className="setup-row">
            <input
              type="text"
              aria-label={`Name ${entry + 1}`}
              value={name}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="off"
              autoFocus={entry === 0}
              onChange={event => rename(entry, event.target.value)}
            />
            <label>
              <input
                type="radio"
                name="starter"
                aria-label={`${name.trim() || `Name ${entry + 1}`} starts`}
                checked={starter === entry}
                onChange={() => setStarter(entry)}
              />
              Starts
            </label>
          </div>
        ))}
        {problem && <p role="alert">{problem}</p>}
        <button type="submit">Start game</button>
      </form>
    </main>
  )
}
