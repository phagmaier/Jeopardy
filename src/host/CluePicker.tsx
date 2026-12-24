import { Fragment, useRef } from 'react'
import { type GameState, type Step, boardValues, isPlayed } from '../game/game.ts'
import { money } from '../game/money.ts'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = {
  titles: string[]
  picker: string
  isHostPlaying: boolean
  state: GameState
  step: number
  onStep: (step: Step) => void
}

export function CluePicker({ titles, picker, isHostPlaying, state, step, onStep }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useFocusWhenLost(heading, step)
  return (
    <>
      <h1 ref={heading} tabIndex={-1}>
        {picker} picks a clue
      </h1>
      <div className="host-grid">
        {titles.map(title => (
          <h2 key={title}>{title}</h2>
        ))}
        {boardValues(state.board).map((value, row) => (
          <Fragment key={value}>
            {titles.map((title, category) => (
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
