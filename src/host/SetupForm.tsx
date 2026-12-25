import { type FormEvent, useRef, useState } from 'react'
import { gameNumbers } from '../bank/bank.ts'
import { loadPlayedGames, loadUnseenSecondBoards, suggestedGame } from '../bank/playedGames.ts'
import { DEFAULT_OPTIONS, type Game, MAX_PLAYERS, MIN_PLAYERS, READING_SECONDS } from '../game/game.ts'
import { type Look, freeLook, usualLooks } from '../game/looks.ts'
import { MAX_NAME_LENGTH, createGame, tidyName } from '../game/setup.ts'
import { ChampionGreeting } from '../history/ChampionGreeting.tsx'
import { ResultsDialog } from '../history/ResultsDialog.tsx'
import { championsAmong } from '../history/leaderboard.ts'
import { loadResults } from '../history/savedResults.ts'
import { LookPicker } from '../LookPicker.tsx'
import { StarterChoice } from '../StarterChoice.tsx'
import artwork from '../spotlight.svg'
import { GameOptionChoices } from './GameOptionChoices.tsx'
import { PictureCredits } from './PictureCredits.tsx'
import { ReadingTimeOption } from './ReadingTimeOption.tsx'

export function SetupForm({ onStart }: { onStart: (game: Game) => void }) {
  const [entries, setEntries] = useState<string[]>(() => Array(MIN_PLAYERS).fill(''))
  const [looks, setLooks] = useState(() => usualLooks(MIN_PLAYERS))
  const [starter, setStarter] = useState(0)
  const [isHostPlaying, setHostPlaying] = useState(false)
  const [hasReadingTime, setReadingTime] = useState(false)
  const [rules, setRules] = useState(DEFAULT_OPTIONS.rules)
  const [length, setLength] = useState(DEFAULT_OPTIONS.length)
  const [playedGames] = useState(loadPlayedGames)
  const [unseenSecondBoards] = useState(loadUnseenSecondBoards)
  const [savedResults, setSavedResults] = useState(loadResults)
  const [gameNumber, setGameNumber] = useState(() => suggestedGame(gameNumbers, playedGames))
  const [problem, setProblem] = useState<string | null>(null)
  const fields = useRef<HTMLInputElement[]>([])

  const changeLook = (entry: number, change: Partial<Look>) =>
    setLooks(looks.map((look, index) => (index === entry ? { ...look, ...change } : look)))

  const add = () => {
    setEntries([...entries, ''])
    setLooks([...looks, freeLook(looks)])
  }

  const remove = (entry: number) => {
    setEntries(entries.filter((_, index) => index !== entry))
    setLooks(looks.filter((_, index) => index !== entry))
    if (entry === starter) setStarter(0)
    else if (entry < starter) setStarter(starter - 1)
    setProblem(null)
    fields.current[Math.max(0, entry - 1)]?.focus()
  }

  const start = (event: FormEvent) => {
    event.preventDefault()
    if (gameNumber === undefined) return setProblem('There are no games in the clue bank yet.')
    const result = createGame(entries.map(tidyName), starter, gameNumber, { isHostPlaying, hasReadingTime, rules, length }, looks)
    if ('problem' in result) return setProblem(result.problem)
    const isReplay = playedGames.includes(gameNumber)
    if (!isReplay || confirm(`Game ${gameNumber} has been played before. Play it again?`)) onStart(result.game)
  }

  return (
    <main className="lobby">
      <div className="lobby-side">
        <img className="artwork" src={artwork} alt="Trivia Night" />
        <ChampionGreeting champions={championsAmong(entries, savedResults.results)} />
        <div className="lobby-links">
          <ResultsDialog saved={savedResults} onChange={() => setSavedResults(loadResults())} />
          <PictureCredits playedGames={playedGames} unseenSecondBoards={unseenSecondBoards} />
        </div>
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
                <LookPicker
                  name={label}
                  look={looks[entry]!}
                  others={looks.filter((_, index) => index !== entry)}
                  onChooseAvatar={avatar => changeLook(entry, { avatar })}
                  onChooseColor={color => changeLook(entry, { color })}
                />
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
                <StarterChoice label={label} isStarter={starter === entry} onChoose={() => setStarter(entry)} />
                {entries.length > MIN_PLAYERS && (
                  <button type="button" className="remove" aria-label={`Remove ${label}`} onClick={() => remove(entry)}>×</button>
                )}
              </div>
            )
          })}
          {entries.length < MAX_PLAYERS && (
            <button type="button" className="add" onClick={add}>
              <span aria-hidden="true">+</span> Add player
            </button>
          )}
        </div>
        <GameOptionChoices rules={rules} length={length} onChooseRules={setRules} onChooseLength={setLength} />
        <label className="host-option">
          <span><strong>Host is playing too</strong><small>Keep answers hidden until you reveal them.</small></span>
          <input className="switch" type="checkbox" role="switch" checked={isHostPlaying} onChange={event => setHostPlaying(event.target.checked)} />
        </label>
        <ReadingTimeOption
          isHostPlaying={isHostPlaying}
          hasReadingTime={hasReadingTime}
          note={`The countdown starts ${READING_SECONDS} seconds later.`}
          onChoose={setReadingTime}
        />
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
