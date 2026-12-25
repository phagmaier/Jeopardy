import { AnswerCountdown } from '../AnswerCountdown.tsx'
import { Countdown } from '../Countdown.tsx'
import { FINAL_SECONDS, type Final } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { ClueView } from '../game/view.ts'
import { ClueText } from './ClueText.tsx'

type FinalProps = {
  clue: ClueView
  final: Exclude<Final, { phase: 'result' }>
  allowance: number
  answerAt: number | null
  players: string[]
  writtenAnswer: string | null
}

export function FinalOnBoard({ clue: { title, content }, final, allowance, answerAt, players, writtenAnswer }: FinalProps) {
  return (
    <section className="board-clue">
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
