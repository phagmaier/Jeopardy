import { Fragment } from 'react'
import { AnswerCountdown } from '../AnswerCountdown.tsx'
import { BuzzerStatus } from '../BuzzerStatus.tsx'
import { Countdown } from '../Countdown.tsx'
import { Result } from '../Result.tsx'
import {
  CLUE_SECONDS, CLUE_VALUES, type CluePosition, FINAL_SECONDS, type Final, MIN_BET, type OpenClue, clueValue, isPicking, isPlayed,
} from '../game/game.ts'
import { money, moneyChange } from '../game/money.ts'
import { PLACES } from '../game/places.ts'
import type { ClueView, GameView } from '../game/view.ts'
import { ClueText } from './ClueText.tsx'
import type { ScoreChange } from './scoreChanges.ts'
import { useScoreChanges } from './useScoreChanges.ts'

function answeringLabel({ buzzed, locked }: OpenClue, player: number) {
  if (buzzed === player) return 'Buzzed in'
  const place = PLACES[locked.indexOf(player)]
  return place ? `Locked in ${place}` : ''
}

type Props = { view: GameView; hasBuzzers?: boolean; onPick?: (position: CluePosition) => void }

export function GameOnBoard({ view, hasBuzzers = false, onPick }: Props) {
  const { players, state, categories, clue, isAnswerComing, writtenAnswer } = view
  const { open, final } = state
  const { changes, settle } = useScoreChanges(view)
  const answerAt = isAnswerComing ? state.answerAt : null
  return (
    <main className="board">
      {open && clue ? (
        <ClueOnBoard clue={clue} open={open} answerAt={answerAt} players={players} hasBuzzers={hasBuzzers} />
      ) : final?.phase === 'result' ? (
        <Result final={final} players={players} scores={state.scores} />
      ) : final && clue ? (
        <FinalOnBoard clue={clue} final={final} answerAt={answerAt} players={players} writtenAnswer={writtenAnswer} />
      ) : (
        <section className="board-grid" aria-label={`Board ${state.board + 1}`}>
          {categories.map(title => (
            <h2 key={title}>{title}</h2>
          ))}
          {CLUE_VALUES[state.board].map((value, row) => (
            <Fragment key={value}>
              {categories.map((title, category) => {
                const isAvailable = !isPlayed(state, { category, row })
                return isAvailable && onPick ? (
                  <button
                    key={title}
                    type="button"
                    className="board-cell"
                    aria-label={`${title}, ${money(value)}`}
                    onClick={() => onPick({ category, row })}
                  >
                    {money(value)}
                  </button>
                ) : <div key={title} className="board-cell">{isAvailable && money(value)}</div>
              })}
            </Fragment>
          ))}
        </section>
      )}
      <ul className="board-scores">
        {players.map((name, player) => {
          let label = open && hasBuzzers ? answeringLabel(open, player) : ''
          if (isPicking(state, player)) label = 'Picks the clue'
          if (final?.phase === 'category' && final.order.includes(player)) label = 'In the final'
          if (final?.phase === 'marking' && !isAnswerComing && final.order[0] === player) label = 'Scoring now'
          if (final?.phase === 'result' && final.winners.includes(player)) label = 'Winner'
          const change = changes.find(latest => latest.player === player)
          return (
            <li key={name} className={change ? verdictOf(change) : label ? 'picking' : undefined}>
              <span>{name}</span>
              <strong>
                {change ? (
                  <ScoreChangeOnBoard key={change.step} change={change} onEnd={() => settle(change)} />
                ) : money(state.scores[player] ?? 0)}
              </strong>
              <span className="picker-label">{label}</span>
            </li>
          )
        })}
      </ul>
    </main>
  )
}

const verdictOf = ({ isRight }: ScoreChange) => (isRight ? 'right' : 'wrong')

function ScoreChangeOnBoard({ change, onEnd }: { change: ScoreChange; onEnd: () => void }) {
  const { isRight, amount } = change
  return (
    <span className="score-change" onAnimationEnd={onEnd}>
      <svg role="img" aria-label={isRight ? 'Right' : 'Wrong'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="5">
        <path d={isRight ? 'M3 13l6 6L21 5' : 'M3 3l18 18M21 3L3 21'} />
      </svg>
      {moneyChange(isRight ? amount : -amount)}
    </span>
  )
}

type FinalProps = {
  clue: ClueView
  final: Exclude<Final, { phase: 'result' }>
  answerAt: number | null
  players: string[]
  writtenAnswer: string | null
}

function FinalOnBoard({ clue: { title, content }, final, answerAt, players, writtenAnswer }: FinalProps) {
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
          ) : answerAt !== null ? <AnswerCountdown answerAt={answerAt} /> : (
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

type ClueProps = { clue: ClueView; open: OpenClue; answerAt: number | null; players: string[]; hasBuzzers: boolean }

function ClueOnBoard({ clue: { title, content }, open, answerAt, players, hasBuzzers }: ClueProps) {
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
      {answerAt !== null && <AnswerCountdown answerAt={answerAt} />}
      {content.answer && <p className="board-answer">{content.answer.text}</p>}
    </section>
  )
}
