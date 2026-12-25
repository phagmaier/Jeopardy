import { Fragment } from 'react'
import { BuzzerStatus } from '../BuzzerStatus.tsx'
import { Countdown } from '../Countdown.tsx'
import { Result } from '../Result.tsx'
import { CLUE_SECONDS, CLUE_VALUES, FINAL_SECONDS, type Final, MIN_BET, type OpenClue, clueValue, isPlayed } from '../game/game.ts'
import { money } from '../game/money.ts'
import { PLACES } from '../game/places.ts'
import type { ClueView, GameView } from '../game/view.ts'
import { ClueText } from './ClueText.tsx'

function answeringLabel({ buzzed, locked }: OpenClue, player: number) {
  if (buzzed === player) return 'Buzzed in'
  const place = PLACES[locked.indexOf(player)]
  return place ? `Locked in ${place}` : ''
}

export function GameOnBoard({ view, hasBuzzers = false }: { view: GameView; hasBuzzers?: boolean }) {
  const { players, state, categories, clue, writtenAnswer } = view
  const { open, final } = state
  return (
    <main className="board">
      {open && clue ? (
        <ClueOnBoard clue={clue} open={open} players={players} hasBuzzers={hasBuzzers} />
      ) : final?.phase === 'result' ? (
        <Result final={final} players={players} scores={state.scores} />
      ) : final && clue ? (
        <FinalOnBoard clue={clue} final={final} players={players} writtenAnswer={writtenAnswer} />
      ) : (
        <section className="board-grid" aria-label={`Board ${state.board + 1}`}>
          {categories.map(title => (
            <h2 key={title}>{title}</h2>
          ))}
          {CLUE_VALUES[state.board].map((value, row) => (
            <Fragment key={value}>
              {categories.map((title, category) => (
                <div key={title} className="board-cell">
                  {!isPlayed(state, { category, row }) && money(value)}
                </div>
              ))}
            </Fragment>
          ))}
        </section>
      )}
      <ul className="board-scores">
        {players.map((name, player) => {
          let label = open && hasBuzzers ? answeringLabel(open, player) : ''
          if (!open && !final && player === state.picker) label = 'Picks the clue'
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

type FinalProps = {
  clue: ClueView
  final: Exclude<Final, { phase: 'result' }>
  players: string[]
  writtenAnswer: string | null
}

function FinalOnBoard({ clue: { title, content }, final, players, writtenAnswer }: FinalProps) {
  return (
    <section className="board-clue">
      {final.phase === 'category' || !content ? (
        <>
          <p>Final clue</p>
          <h1>{title}</h1>
          <p>In the final? Bet from $0 to your score.</p>
        </>
      ) : (
        <>
          <p>{title}</p>
          <ClueText content={content} />
          {final.phase === 'writing' ? (
            <>
              <p className="board-write">Write your answer.</p>
              <Countdown endsAt={final.endsAt} from={FINAL_SECONDS} />
            </>
          ) : (
            <>
              <p className="board-answer">{content.answer?.text}</p>
              {final.bet !== null && (
                <p>
                  {players[final.order[0]!]} {writtenAnswer && `wrote “${writtenAnswer}” and `}
                  bets <strong>{money(final.bet)}</strong>
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}

type ClueProps = { clue: ClueView; open: OpenClue; players: string[]; hasBuzzers: boolean }

function ClueOnBoard({ clue: { title, content }, open, players, hasBuzzers }: ClueProps) {
  const { dailyDouble, buzzersOpenAt, answerShown, endsAt } = open
  const picker = dailyDouble && players[dailyDouble.player]
  if (!content) {
    return (
      <section className="board-clue">
        <p>{title}</p>
        <h1>Daily Double</h1>
        <p>{picker}, bet <strong>{money(MIN_BET)} to {money(dailyDouble?.maximum ?? 0)}</strong></p>
      </section>
    )
  }
  return (
    <section className="board-clue">
      <p>{title} {dailyDouble && `· ${picker} bets`} <strong>{money(clueValue(open))}</strong></p>
      <ClueText content={content} />
      {hasBuzzers && !answerShown && buzzersOpenAt !== null && (
        <p className="board-buzzers"><BuzzerStatus open={open} players={players} /></p>
      )}
      {!answerShown && endsAt !== null && <Countdown endsAt={endsAt} from={CLUE_SECONDS} />}
      {content.answer && <p className="board-answer">{content.answer.text}</p>}
    </section>
  )
}
