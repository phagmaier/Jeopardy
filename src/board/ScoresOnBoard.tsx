import { type OpenClue, canSteal, isPicking, maximumFinalBet, speakerIn } from '../game/game.ts'
import { money, moneyChange } from '../game/money.ts'
import { PLACES } from '../game/places.ts'
import type { GameView } from '../game/view.ts'
import type { ScoreChange } from './scoreChanges.ts'
import { useScoreChanges } from './useScoreChanges.ts'

function answeringLabel(open: OpenClue, player: number) {
  if (speakerIn(open) !== player) return ''
  return open.buzzed === player ? 'Buzzed in' : 'Answering'
}

function queueNote({ locked, turnsTaken, answerShown }: OpenClue, player: number) {
  const position = locked.indexOf(player)
  if (position < 0) return ''
  if (answerShown) return `Locked in ${PLACES[position]}`
  return position < turnsTaken ? 'Has answered' : `Answers ${PLACES[position]}`
}

function turnNote(open: OpenClue, player: number, hasBuzzers: boolean) {
  if (open.missed.includes(player)) return 'Missed'
  if (canSteal(open, player)) return 'Can steal'
  return hasBuzzers ? queueNote(open, player) : ''
}

export function ScoresOnBoard({ view, hasBuzzers }: { view: GameView; hasBuzzers: boolean }) {
  const { players, state, isAnswerComing } = view
  const { open, final } = state
  const { changes, settle } = useScoreChanges(view)
  return (
    <ul className="board-scores">
      {players.map((name, player) => {
        let label = open && hasBuzzers ? answeringLabel(open, player) : ''
        if (isPicking(state, player)) label = 'Picks the clue'
        if (final?.phase === 'category' && final.order.includes(player)) label = `Bets up to ${money(maximumFinalBet(state, player))}`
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
            <span className="picker-label">{label || (open && turnNote(open, player, hasBuzzers))}</span>
          </li>
        )
      })}
    </ul>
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
