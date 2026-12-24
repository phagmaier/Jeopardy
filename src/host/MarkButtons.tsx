import type { RefObject } from 'react'
import { type OpenClue, type Step, canMark, clueValue } from '../game/game.ts'
import { money } from '../game/money.ts'

type Props = {
  name: string
  player: number
  open: OpenClue
  rightButton?: RefObject<HTMLButtonElement | null>
  onStep: (step: Step) => void
}

export function MarkButtons({ name, player, open, rightButton, onStep }: Props) {
  const value = clueValue(open.row)
  const isDisabled = !canMark(open, player)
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
