import type { Ref } from 'react'
import { AnswerCountdown } from '../AnswerCountdown.tsx'
import { BuzzerStatus } from '../BuzzerStatus.tsx'
import { Countdown } from '../Countdown.tsx'
import { CLUE_SECONDS, MIN_BET, type OpenClue, clueValue } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { ClueView } from '../game/view.ts'
import { ClueText } from './ClueText.tsx'

type ClueProps = {
  clue: ClueView
  open: OpenClue
  answerAt: number | null
  players: string[]
  hasBuzzers: boolean
  isExpanding: boolean
  ref: Ref<HTMLElement>
}

export function ClueOnBoard({ clue: { title, content }, open, answerAt, players, hasBuzzers, isExpanding, ref }: ClueProps) {
  const { dailyDouble, buzzersOpenAt, answerShown, endsAt } = open
  const className = isExpanding ? 'board-clue expanding' : 'board-clue'
  const picker = dailyDouble && players[dailyDouble.player]
  if (!content) {
    return (
      <section className={className} ref={ref}>
        <p>{title}</p>
        <h1>Daily Double</h1>
        <p>{picker}, bet <strong>{money(MIN_BET)} to {money(dailyDouble?.maximum ?? 0)}</strong></p>
      </section>
    )
  }
  return (
    <section className={className} ref={ref}>
      <p>{title} {dailyDouble && `· ${picker} bets`} <strong>{money(clueValue(open))}</strong></p>
      <ClueText content={content} />
      {hasBuzzers && !answerShown && buzzersOpenAt !== null && (
        <p className="board-buzzers"><BuzzerStatus open={open} players={players} /></p>
      )}
      {!answerShown && endsAt !== null && (
        <Countdown endsAt={endsAt} from={CLUE_SECONDS} overtime={dailyDouble ? undefined : 'Overtime. The host decides'} />
      )}
      {answerAt !== null && <AnswerCountdown answerAt={answerAt} />}
      {content.answer && <p className="board-answer">{content.answer.text}</p>}
    </section>
  )
}
