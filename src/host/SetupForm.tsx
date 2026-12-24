import { type FormEvent, useRef, useState } from 'react'
import { gameNumbers } from '../bank/bank.ts'
import { loadPlayedGames, suggestedGame } from '../bank/playedGames.ts'
import { type Game, MAX_PLAYERS, MIN_PLAYERS } from '../game/game.ts'
import { MAX_NAME_LENGTH, createGame } from '../game/setup.ts'
import { PlayerFace } from '../PlayerFace.tsx'
import artwork from '../spotlight.svg'
import { PictureCredits } from './PictureCredits.tsx'

export function SetupForm({ onStart }: { onStart: (game: Game) => void }) {
  const [entries, setEntries] = useState<string[]>(() => Array(MIN_PLAYERS).fill(''))
  const [starter, setStarter] = useState(0)
  const [isHostPlaying, setHostPlaying] = useState(false)
  const [playedGames] = useState(loadPlayedGames)
  const [gameNumber, setGameNumber] = useState(() => suggestedGame(gameNumbers, playedGames))
  const [problem, setProblem] = useState<string | null>(null)
  const fields = useRef<HTMLInputElement[]>([])

  const remove = (entry: number) => {
    setEntries(entries.filter((_, index) => index !== entry))
    if (entry === starter) setStarter(0)
    else if (entry < starter) setStarter(starter - 1)
    setProblem(null)
    fields.current[Math.max(0, entry - 1)]?.focus()
  }

  const start = (event: FormEvent) => {
    event.preventDefault()
    if (gameNumber === undefined) return setProblem('There are no games in the clue bank yet.')
    const result = createGame(entries, starter, gameNumber, isHostPlaying)
    if ('problem' in result) return setProblem(result.problem)
    const isReplay = playedGames.includes(gameNumber)
    if (!isReplay || confirm(`Game ${gameNumber} has been played before. Play it again?`)) onStart(result.game)
  }

  return (
    <main className="lobby">
      <div className="lobby-side">
        <img className="artwork" src={artwork} alt="Trivia Night" />
        <PictureCredits playedGames={playedGames} />
      </div>
      <form className="panel setup" onSubmit={start} onChange={() => setProblem(null)}>
        <div className="setup-heading">
          <h1>Who’s playing?</h1>
          <label className="game-choice">
            <strong>Game</strong>
            <select value={gameNumber} onChange={event => setGameNumber(Number(event.target.value))}>
              {gameNumbers.map(number => (
                <option key={number} value={number}>
                  {number}{playedGames.includes(number) && ' (played)'}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>Add {MIN_PLAYERS}–{MAX_PLAYERS} players or teams. Pick who starts.</p>
        <div className="roster">
          {entries.map((name, entry) => {
            const label = name.trim() || `Player ${entry + 1}`
            return (
              <div key={entry} className="setup-row">
                <PlayerFace player={entry} />
                <input
                  type="text"
                  placeholder={`Player ${entry + 1}`}
                  aria-label={`Name ${entry + 1}`}
                  value={name}
                  maxLength={MAX_NAME_LENGTH}
                  autoComplete="off"
                  autoFocus={entry === 0 || entry >= MIN_PLAYERS}
                  ref={field => { if (field) fields.current[entry] = field }}
                  onChange={event => setEntries(entries.map((value, index) => index === entry ? event.target.value : value))}
                />
                <label className="starter" title={`${label} goes first`}>
                  <input
                    type="radio"
                    name="starter"
                    aria-label={`${label} starts`}
                    checked={starter === entry}
                    onChange={() => setStarter(entry)}
                  />
                  <svg aria-hidden="true" viewBox="0 0 28 28" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                    <path d="m14 2 3.9 7.8 8.6 1.3-6.3 6.1 1.5 8.6-7.7-4.1-7.7 4.1 1.5-8.6-6.3-6.1 8.6-1.3Z" />
                  </svg>
                  {entry === starter && <span>Starts</span>}
                </label>
                {entries.length > MIN_PLAYERS && (
                  <button type="button" className="remove" aria-label={`Remove ${label}`} onClick={() => remove(entry)}>×</button>
                )}
              </div>
            )
          })}
          {entries.length < MAX_PLAYERS && (
            <button type="button" className="add" onClick={() => setEntries([...entries, ''])}>
              <span aria-hidden="true">+</span> Add player
            </button>
          )}
        </div>
        <label className="host-option">
          <span><strong>Host is playing too</strong><small>Keep answers hidden until you reveal them.</small></span>
          <input className="switch" type="checkbox" role="switch" checked={isHostPlaying} onChange={event => setHostPlaying(event.target.checked)} />
        </label>
        {problem && <p className="problem" role="alert">{problem}</p>}
        <button className="primary start" type="submit">
          Start game
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12h17m-7-7 7 7-7 7" />
          </svg>
        </button>
      </form>
    </main>
  )
}
