import { type FormEvent, useState } from 'react'
import { gameNumbers } from '../bank/bank.ts'
import { suggestedGame } from '../bank/playedGames.ts'
import { type Game, MAX_PLAYERS, MIN_PLAYERS } from '../game/game.ts'
import { MAX_NAME_LENGTH, createGame } from '../game/setup.ts'

type Props = { playedGames: number[]; onStart: (game: Game) => void }

export function SetupForm({ playedGames, onStart }: Props) {
  const [entries, setEntries] = useState(() => Array.from({ length: MAX_PLAYERS }, () => ''))
  const [starter, setStarter] = useState(0)
  const [gameNumber, setGameNumber] = useState(() => suggestedGame(gameNumbers, playedGames))
  const [problem, setProblem] = useState<string | null>(null)

  const rename = (entry: number, name: string) =>
    setEntries(entries.map((current, index) => (index === entry ? name : current)))

  const start = (event: FormEvent) => {
    event.preventDefault()
    if (gameNumber === undefined) return setProblem('There are no games in the clue bank yet.')
    const result = createGame(entries, starter, gameNumber)
    if ('problem' in result) return setProblem(result.problem)
    const isReplay = playedGames.includes(gameNumber)
    if (!isReplay || confirm(`Game ${gameNumber} has been played before. Play it again?`)) onStart(result.game)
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
        <label className="setup-game">
          Game
          <select value={gameNumber} onChange={event => setGameNumber(Number(event.target.value))}>
            {gameNumbers.map(number => (
              <option key={number} value={number}>
                Game {number}
                {playedGames.includes(number) && ' (played)'}
              </option>
            ))}
          </select>
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button type="submit" className="primary">Start game</button>
      </form>
    </main>
  )
}
