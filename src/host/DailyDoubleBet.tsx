import { useRef } from 'react'
import { type GameState, type Step, dailyDoubleBetLimits } from '../game/game.ts'
import { BetForm } from './BetForm.tsx'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = {
  title: string
  name: string
  state: GameState
  bettor: number
  step: number
  onStep: (step: Step) => void
}

export function DailyDoubleBet({ title, name, state, bettor, step, onStep }: Props) {
  const input = useRef<HTMLInputElement>(null)
  useFocusWhenLost(input, step)
  return (
    <>
      <h1>Daily Double in {title}</h1>
      <p>Only {name} answers. The clue appears after the bet.</p>
      <BetForm
        name={name}
        {...dailyDoubleBetLimits(state, bettor)}
        input={input}
        actions={[
          { label: 'Place bet and show the clue', className: 'primary', onBet: amount => onStep({ type: 'bet', amount }) },
        ]}
      />
    </>
  )
}
