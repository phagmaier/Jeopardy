import { MIN_BET, type Move } from '../game/game.ts'
import { BetForm } from './BetForm.tsx'

type Props = { title: string; picker: string; maximum: number; onMove: (move: Move) => boolean }

export function DailyDoubleBet({ title, picker, maximum, onMove }: Props) {
  return (
    <div className="host-clue">
      <section className="panel prompt">
        <h1>Daily Double</h1>
        <p className="host-clue-text">{title}</p>
        <div className="answer">Only {picker} answers.</div>
      </section>
      <BetForm minimum={MIN_BET} maximum={maximum} onMove={onMove} />
    </div>
  )
}
