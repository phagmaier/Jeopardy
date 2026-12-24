import type { RefObject } from 'react'
import { type OpenClue, type Step, canMark } from '../game/game.ts'
import { money } from '../game/money.ts'

type Props = {
  name: string
  player: number
  open: OpenClue
  stake: number
  rightButton?: RefObject<HTMLButtonElement | null>
  onStep: (step: Step) => void
}

export function MarkButtons({ name, player, open, stake, rightButton, onStep }: Props) {
  const isDisabled = !canMark(open, player)
  return (
    <>
      <button
        ref={rightButton}
        className="right"
        aria-label={`${name} is right, add ${money(stake)}`}
        disabled={isDisabled}
        onClick={() => onStep({ type: 'right', player })}
      >
        Right +{money(stake)}
      </button>
      <button
        className="wrong"
        aria-label={`${name} is wrong, subtract ${money(stake)}`}
        disabled={isDisabled}
        onClick={() => onStep({ type: 'wrong', player })}
      >
        Wrong {money(-stake)}
      </button>
    </>
  )
}
