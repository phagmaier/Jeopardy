import { useRef } from 'react'
import type { GameOptions } from '../game/game.ts'
import { money } from '../game/money.ts'
import { SHORT_PLACES } from '../game/places.ts'
import { standingsOf } from '../game/standings.ts'
import { sentenceCase } from '../sentenceCase.ts'
import type { GameResult } from './gameResult.ts'
import { MIN_ANSWERS, MIN_TOPIC_ANSWERS, type PlayerRecord, leaderboardOf } from './leaderboard.ts'
import { type SavedResults, eraseResults, removeResult } from './savedResults.ts'

const RULES_LABELS: Record<GameOptions['rules'], string> = { classic: 'Classic', family: 'Family' }

const modeLabel = ({ rules, length }: Pick<GameOptions, 'rules' | 'length'>) =>
  length === 'short' ? `${RULES_LABELS[rules]}, one board` : RULES_LABELS[rules]

const percent = (share: number) => `${Math.round(share * 100)}%`

const finishTime = ({ finishedAt }: GameResult) =>
  new Date(finishedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export function ResultsDialog({ saved: { results, isUnreadable }, onChange }: { saved: SavedResults; onChange: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const change = (question: string, update: () => void) => {
    if (!confirm(question)) return
    update()
    onChange()
    closeButton.current?.focus()
  }
  const remove = (result: GameResult) =>
    change(
      `Remove game ${result.gameNumber} from ${finishTime(result)}? It will no longer count for anyone, and this can’t be undone.`,
      () => removeResult(result.id),
    )
  const erase = () => change('Erase the saved results and start again? This can’t be undone.', eraseResults)
  return (
    <>
      <button type="button" className="credits-button" onClick={() => dialog.current?.showModal()}>Results</button>
      <dialog className="panel results" ref={dialog} aria-labelledby="results">
        <header>
          <h2 id="results">Results</h2>
          <button type="button" className="primary" ref={closeButton} onClick={() => dialog.current?.close()}>Close</button>
        </header>
        {isUnreadable ? (
          <>
            <p>This version can’t read the saved results. They’ve been left as they are, and new games aren’t being added.</p>
            <button type="button" onClick={erase}>Erase them and start again</button>
          </>
        ) : results.length === 0 ? (
          <p>No finished games yet. A game played here is added when it ends.</p>
        ) : (
          <>
            <Leaderboard records={leaderboardOf(results)} />
            <p>
              Accuracy appears after {MIN_ANSWERS} answers, and a strongest topic after {MIN_TOPIC_ANSWERS} answers in it. Names that match count
              as one, whatever the capital letters or spaces. If a game belongs to someone else with that name, remove it.
            </p>
            <h3>Games</h3>
            <ul>
              {results.toReversed().map(result => (
                <li key={result.id}>
                  <div><strong>Game {result.gameNumber}</strong> · {modeLabel(result)}<small>{finishTime(result)}</small></div>
                  <Placings result={result} />
                  <button type="button" aria-label={`Remove game ${result.gameNumber} from ${finishTime(result)}`} onClick={() => remove(result)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </dialog>
    </>
  )
}

function Leaderboard({ records }: { records: PlayerRecord[] }) {
  return (
    <div className="leaderboard">
      <table>
        <thead>
          <tr>
            {['Name', 'Wins', 'Games', 'Best score', 'Accuracy', 'Strongest topic', 'Best streak'].map(title => <th key={title} scope="col">{title}</th>)}
          </tr>
        </thead>
        <tbody>
          {records.map(({ name, wins, games, bestScores, accuracy, strongestTopic, longestStreak }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{wins}</td>
              <td>{games}</td>
              <td>
                {bestScores.map(best => (
                  <div key={modeLabel(best)}><strong>{money(best.score)}</strong> <small>{modeLabel(best)}</small></div>
                ))}
              </td>
              <td>{accuracy === null ? '–' : percent(accuracy)}</td>
              <td>{strongestTopic ? `${sentenceCase(strongestTopic.topic)}, ${percent(strongestTopic.share)}` : '–'}</td>
              <td>{longestStreak === 0 ? '–' : longestStreak === 1 ? '1 win' : `${longestStreak} wins`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Placings({ result: { players } }: { result: GameResult }) {
  return (
    <ol>
      {standingsOf(players.map(({ score }) => score)).map(({ player, score, place }) => (
        <li key={player}><small>{SHORT_PLACES[place - 1]}</small> {players[player]!.name} <strong>{money(score)}</strong></li>
      ))}
    </ol>
  )
}
