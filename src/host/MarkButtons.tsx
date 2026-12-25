import type { RefObject } from 'react'
import { type OpenClue, type Move, canMark, clueValue, missCost } from '../game/game.ts'
import { money } from '../game/money.ts'

type Props = {
  name: string
  player: number
  rightButton?: RefObject<HTMLButtonElement | null>
  onMove: (move: Move) => void
} & ({ open: OpenClue } | { bet: number })

export function MarkButtons(props: Props) {
  const { name, player, rightButton, onMove } = props
  const [value, cost] = 'open' in props ? [clueValue(props.open), missCost(props.open)] : [props.bet, props.bet]
  const isDisabled = 'open' in props && !canMark(props.open, player)
  return (
    <>
      <button
        className="right"
        ref={rightButton}
        aria-label={`${name} is right, add ${money(value)}`}
        disabled={isDisabled}
        onClick={() => onMove({ type: 'right', player })}
      >
        Right +{money(value)}
      </button>
      <button
        className="wrong"
        aria-label={`${name} is wrong, subtract ${money(cost)}`}
        disabled={isDisabled}
        onClick={() => onMove({ type: 'wrong', player })}
      >
        Wrong {money(-cost)}
      </button>
    </>
  )
}
