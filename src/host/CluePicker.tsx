import { Fragment, useRef } from 'react'
import { categoriesOf } from '../bank/bank.ts'
import { CLUE_VALUES, type GameState, type Step, isPlayed } from '../game/game.ts'
import { money } from '../game/money.ts'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = {
  gameNumber: number
  picker: string
  isHostPlaying: boolean
  state: GameState
  step: number
  onStep: (step: Step) => void
}

export function CluePicker({ gameNumber, picker, isHostPlaying, state, step, onStep }: Props) {
  const categories = categoriesOf(gameNumber, state.board)
  const values = CLUE_VALUES[state.board]
  const heading = useRef<HTMLHeadingElement>(null)
  useFocusWhenLost(heading, step)
  return (
    <>
      <div className="round-title">
        <h1 ref={heading} tabIndex={-1}>{picker} picks a clue</h1>
        <span>Board {state.board + 1} · {categories.length * values.length - state.played.length} left</span>
      </div>
      <div className="host-grid">
        {categories.map(({ title }) => (
          <h2 key={title}>{title}</h2>
        ))}
        {values.map((value, row) => (
          <Fragment key={value}>
            {categories.map(({ title }, category) => (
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
