import { MIN_BET, type Move } from '../game/game.ts'
import { BetForm } from './BetForm.tsx'

type Props = {
  title: string
  picker: string
  maximum: number
  isPickerConnected: boolean
  onMove: (move: Move) => boolean
}

export function DailyDoubleBet({ title, picker, maximum, isPickerConnected, onMove }: Props) {
  return (
    <div className="host-clue">
      <section className="panel prompt">
        <h1>Daily Double</h1>
        <p className="host-clue-text">{title}</p>
        <div className="answer">Only {picker} answers.</div>
      </section>
      <BetForm
        note={isPickerConnected ? `${picker} can bet on their own device, or you can enter the bet here.` : undefined}
        minimum={MIN_BET}
        maximum={maximum}
        submitLabel="Place bet and show the clue"
        onBet={amount => onMove({ type: 'bet', amount })}
      />
    </div>
  )
}
