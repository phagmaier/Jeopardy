import { Fragment, useEffect } from 'react'
import { Countdown } from '../Countdown.tsx'
import { Result } from '../Result.tsx'
import { categoriesOf, clueAt, finalClueOf } from '../bank/bank.ts'
import { CLUE_VALUES, type Final, type Game, MIN_BET, type OpenClue, clueValue, isPlayed, stateOf } from '../game/game.ts'
import { money } from '../game/money.ts'
import artwork from '../spotlight.svg'
import type { BoardSession } from '../windows/boardSession.ts'
import { useObservable } from '../windows/observable.ts'
import { ClueText } from './ClueText.tsx'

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
  const categories = categoriesOf(game.gameNumber, state.board)
  return (
    <main className="board">
      {state.open ? (
        <ClueOnBoard gameNumber={game.gameNumber} open={state.open} picker={game.players[state.picker] ?? ''} />
      ) : final?.phase === 'result' ? (
        <Result final={final} players={game.players} scores={state.scores} />
      ) : final ? (
        <FinalOnBoard gameNumber={game.gameNumber} final={final} players={game.players} />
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

type FinalProps = { gameNumber: number; final: Exclude<Final, { phase: 'result' }>; players: string[] }

function FinalOnBoard({ gameNumber, final, players }: FinalProps) {
  const { title, clue } = finalClueOf(gameNumber)
  return (
    <section className="board-clue">
      {final.phase === 'category' ? (
        <>
          <p>Final clue</p>
          <h1>{title}</h1>
          <p>In the final? Write down a bet from $0 to your score.</p>
        </>
      ) : (
        <>
          <p>{title}</p>
          <ClueText gameNumber={gameNumber} clue={clue} />
          {final.phase === 'writing' ? (
            <>
              <p>Write down your answer.</p>
              <Countdown endsAt={final.endsAt} />
            </>
          ) : (
            <>
              <p className="board-answer">{clue.answer}</p>
              {final.bet !== null && <p>{players[final.order[0]!]} bets <strong>{money(final.bet)}</strong></p>}
            </>
          )}
        </>
      )}
    </section>
  )
}

function ClueOnBoard({ gameNumber, open, picker }: { gameNumber: number; open: OpenClue; picker: string }) {
  const { dailyDouble } = open
  const { title, clue } = clueAt(gameNumber, open)
  if (dailyDouble?.bet === null) {
    return (
      <section className="board-clue">
        <p>{title}</p>
        <h1>Daily Double</h1>
        <p>{picker}, bet <strong>{money(MIN_BET)} to {money(dailyDouble.maximum)}</strong></p>
      </section>
    )
  }
  return (
    <section className="board-clue">
      <p>{title} {dailyDouble && `· ${picker} bets`} <strong>{money(clueValue(open))}</strong></p>
      <ClueText gameNumber={gameNumber} clue={clue} />
      {!open.answerShown && open.endsAt !== null && <Countdown endsAt={open.endsAt} />}
      {open.answerShown && <p className="board-answer">{clue.answer}</p>}
    </section>
  )
}
