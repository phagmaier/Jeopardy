import { Fragment, useEffect } from 'react'
import { Countdown } from '../Countdown.tsx'
import { Result } from '../Result.tsx'
import { clueAt, finalClue, placeholderBoard } from '../clues/placeholderBoard.ts'
import { CLUE_VALUES, type Final, type Game, MIN_BET, type OpenClue, clueValue, isPlayed, stateOf } from '../game/game.ts'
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
  const { final } = state
  const categories = placeholderBoard[state.board]
  return (
    <main className="board">
      {state.open ? (
        <ClueOnBoard clue={state.open} picker={game.players[state.picker] ?? ''} />
      ) : final?.phase === 'result' ? (
        <Result final={final} players={game.players} scores={state.scores} />
      ) : final ? (
        <FinalOnBoard final={final} players={game.players} />
      ) : (
        <section className="board-grid" aria-label={`Board ${state.board + 1}`}>
          {categories.map(({ title }) => (
            <h2 key={title}>{title}</h2>
          ))}
          {CLUE_VALUES[state.board].map((value, row) => (
            <Fragment key={value}>
              {categories.map(({ title }, category) => (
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
          let label = ''
          if (!state.open && !final && player === state.picker) label = 'Picks the clue'
          if (final?.phase === 'category' && final.order.includes(player)) label = 'In the final'
          if (final?.phase === 'marking' && final.order[0] === player) label = 'Scoring now'
          if (final?.phase === 'result' && final.winners.includes(player)) label = 'Winner'
          return (
            <li key={name} className={label ? 'picking' : undefined}>
              <span>{name}</span>
              <strong>{money(state.scores[player] ?? 0)}</strong>
              <span className="picker-label">{label}</span>
            </li>
          )
        })}
      </ul>
    </main>
  )
}

function FinalOnBoard({ final, players }: { final: Exclude<Final, { phase: 'result' }>; players: string[] }) {
  return (
    <section className="board-clue">
      {final.phase === 'category' ? (
        <>
          <p>Final clue</p>
          <h1>{finalClue.title}</h1>
          <p>In the final? Write down a bet from $0 to your score.</p>
        </>
      ) : (
        <>
          <p>{finalClue.title}</p>
          <h1>{finalClue.text}</h1>
          {final.phase === 'writing' ? (
            <>
              <p>Write down your answer.</p>
              <Countdown endsAt={final.endsAt} />
            </>
          ) : (
            <>
              <p className="board-answer">{finalClue.answer}</p>
              {final.bet !== null && <p>{players[final.order[0]!]} bets <strong>{money(final.bet)}</strong></p>}
            </>
          )}
        </>
      )}
    </section>
  )
}

function ClueOnBoard({ clue, picker }: { clue: OpenClue; picker: string }) {
  const { dailyDouble } = clue
  if (dailyDouble?.bet === null) {
    return (
      <section className="board-clue">
        <p>{placeholderBoard[clue.board][clue.category]?.title}</p>
        <h1>Daily Double</h1>
        <p>{picker}, bet <strong>{money(MIN_BET)} to {money(dailyDouble.maximum)}</strong></p>
      </section>
    )
  }
  const { title, text, answer } = clueAt(clue)
  return (
    <section className="board-clue">
      <p>{title} {dailyDouble && `· ${picker} bets`} <strong>{money(clueValue(clue))}</strong></p>
      <h1>{text}</h1>
      {!clue.answerShown && clue.endsAt !== null && <Countdown endsAt={clue.endsAt} />}
      {clue.answerShown && <p className="board-answer">{answer}</p>}
    </section>
  )
}
