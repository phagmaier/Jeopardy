import { Fragment, useEffect } from 'react'
import { clueAt, placeholderBoard } from '../clues/placeholderBoard.ts'
import { CLUE_VALUES, type Game, type OpenClue, clueValue, isBoardFinished, isPlayed, stateOf } from '../game/game.ts'
import { money } from '../game/money.ts'
import artwork from '../spotlight.svg'
import type { BoardSession } from '../windows/boardSession.ts'
import { useObservable } from '../windows/observable.ts'

function useFullScreenKey() {
  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (event.repeat || event.key.toLowerCase() !== 'f' || event.ctrlKey || event.metaKey || event.altKey) return
      if (document.fullscreenElement) void document.exitFullscreen()
      else void document.documentElement.requestFullscreen()
    }
    addEventListener('keydown', toggle)
    return () => removeEventListener('keydown', toggle)
  }, [])
}

export function BoardWindow({ session }: { session: BoardSession }) {
  const game = useObservable(session.game)
  useFullScreenKey()
  if (!game) {
    return (
      <main className="board board-message">
        <img src={artwork} alt="Trivia Night" />
        <div>
          <h1>Waiting for the host</h1>
          <p>Move this window to the extended TV display.</p>
          <p className="fullscreen-hint">Press <kbd>F</kbd> for full screen</p>
        </div>
      </main>
    )
  }
  return <GameOnBoard game={game} />
}

function GameOnBoard({ game }: { game: Game }) {
  const state = stateOf(game)
  const isFinished = isBoardFinished(state)
  return (
    <main className="board">
      {state.open ? (
        <ClueOnBoard clue={state.open} />
      ) : isFinished ? (
        <section className="board-message">
          <h1>Board complete!</h1>
        </section>
      ) : (
        <section className="board-grid">
          {placeholderBoard.map(({ title }) => (
            <h2 key={title}>{title}</h2>
          ))}
          {CLUE_VALUES.map((value, row) => (
            <Fragment key={value}>
              {placeholderBoard.map(({ title }, category) => (
                <div key={title} className="board-cell">
                  {!isPlayed(state, { category, row }) && money(value)}
                </div>
              ))}
            </Fragment>
          ))}
        </section>
      )}
      <ul className="board-scores">
        {game.players.map((name, player) => {
          const isPicking = !state.open && !isFinished && player === state.picker
          return (
            <li key={name} className={isPicking ? 'picking' : undefined}>
              <span>{name}</span>
              <strong>{money(state.scores[player] ?? 0)}</strong>
              <span className="picker-label">{isPicking && 'Picks the clue'}</span>
            </li>
          )
        })}
      </ul>
    </main>
  )
}

function ClueOnBoard({ clue }: { clue: OpenClue }) {
  const { title, text, answer } = clueAt(clue)
  return (
    <section className="board-clue">
      <p>{title} <strong>{money(clueValue(clue.row))}</strong></p>
      <h1>{text}</h1>
      {clue.answerShown && <p className="board-answer">{answer}</p>}
    </section>
  )
}
