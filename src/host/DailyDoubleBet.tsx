import { placeholderBoard } from '../clues/placeholderBoard.ts'
import { MIN_BET, type OpenClue, type Step } from '../game/game.ts'
import { BetForm } from './BetForm.tsx'

type Props = { open: OpenClue; picker: string; maximum: number; onStep: (step: Step) => boolean }

export function DailyDoubleBet({ open, picker, maximum, onStep }: Props) {
  return (
    <div className="host-clue">
      <section className="panel prompt">
        <h1>Daily Double</h1>
        <p className="host-clue-text">{placeholderBoard[open.board][open.category]?.title}</p>
        <div className="answer">Only {picker} answers.</div>
      </section>
      <BetForm minimum={MIN_BET} maximum={maximum} onStep={onStep} />
    </div>
  )
}
