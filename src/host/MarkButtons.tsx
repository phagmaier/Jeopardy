import type { RefObject } from 'react'
import { type OpenClue, type Step, canMark, clueValue } from '../game/game.ts'
import { money } from '../game/money.ts'

type Props = {
  name: string
  player: number
  rightButton?: RefObject<HTMLButtonElement | null>
  onStep: (step: Step) => void
} & ({ open: OpenClue } | { bet: number })

export function MarkButtons(props: Props) {
  const { name, player, rightButton, onStep } = props
  const value = 'open' in props ? clueValue(props.open) : props.bet
  const isDisabled = 'open' in props && !canMark(props.open, player)
  return (
    <>
      <button
        className="right"
        ref={rightButton}
        aria-label={`${name} is right, add ${money(value)}`}
        disabled={isDisabled}
        onClick={() => onStep({ type: 'right', player })}
      >
        Right +{money(value)}
      </button>
      <button
        className="wrong"
        aria-label={`${name} is wrong, subtract ${money(value)}`}
        disabled={isDisabled}
        onClick={() => onStep({ type: 'wrong', player })}
      >
        Wrong {money(-value)}
      </button>
    </>
  )
}
