import { Fragment, useRef } from 'react'
import { placeholderBoard } from '../clues/placeholderBoard.ts'
import { CLUE_VALUES, type GameState, type Step, isPlayed } from '../game/game.ts'
import { money } from '../game/money.ts'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = {
  picker: string
  isHostPlaying: boolean
  state: GameState
  step: number
  onStep: (step: Step) => void
}

export function CluePicker({ picker, isHostPlaying, state, step, onStep }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useFocusWhenLost(heading, step)
  return (
    <>
      <div className="round-title">
        <h1 ref={heading} tabIndex={-1}>{picker} picks a clue</h1>
        <span>{placeholderBoard.length * CLUE_VALUES.length - state.played.length} left</span>
      </div>
      <div className="host-grid">
        {placeholderBoard.map(({ title }) => (
          <h2 key={title}>{title}</h2>
        ))}
        {CLUE_VALUES.map((value, row) => (
          <Fragment key={value}>
            {placeholderBoard.map(({ title }, category) => (
              <button
                key={title}
                aria-label={`${title}, ${money(value)}`}
                disabled={isPlayed(state, { category, row })}
                onClick={() => onStep({ type: 'open', category, row, isHostPlaying })}
              >
                {money(value)}
              </button>
            ))}
          </Fragment>
        ))}
      </div>
    </>
  )
}
