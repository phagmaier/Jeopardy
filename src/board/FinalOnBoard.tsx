import { AnswerCountdown } from '../AnswerCountdown.tsx'
import { Countdown } from '../Countdown.tsx'
import { FINAL_SECONDS, type Final } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { ClueView } from '../game/view.ts'
import { ClueText } from './ClueText.tsx'
import { classNames } from './classNames.ts'
import { whenAnimationEnds } from './whenAnimationEnds.ts'

type FinalProps = {
  clue: ClueView
  final: Exclude<Final, { phase: 'result' }>
  allowance: number
  answerAt: number | null
  players: string[]
  writtenAnswer: string | null
  isArriving: boolean
  onArrived: () => void
}

export function FinalOnBoard(props: FinalProps) {
  const { clue: { title, content }, final, allowance, answerAt, players, writtenAnswer, isArriving, onArrived } = props
  const className = classNames('board-clue', 'final-clue', final.phase === 'category' && 'final-title', isArriving && 'arriving')
  return (
    <section className={className} onAnimationEnd={whenAnimationEnds(onArrived)}>
      {final.phase === 'category' || !content ? (
        <>
          <p>Final clue</p>
          <h1>{title}</h1>
          <p>
            {allowance > 0
              ? `Everyone’s in. Bet from $0 to your score, or to ${money(allowance)} if that’s more.`
              : 'In the final? Bet from $0 to your score.'}
          </p>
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
