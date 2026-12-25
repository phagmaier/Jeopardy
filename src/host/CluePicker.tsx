import { Fragment, useRef } from 'react'
import { CLUE_VALUES, type Move, isPlayed } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { GameView } from '../game/view.ts'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = { view: GameView; isPickerConnected: boolean; onMove: (move: Move) => void }

export function CluePicker({ view, isPickerConnected, onMove }: Props) {
  const { players, isHostPlaying, state, categories, step } = view
  const values = CLUE_VALUES[state.board]
  const heading = useRef<HTMLHeadingElement>(null)
  useFocusWhenLost(heading, step)
  return (
    <>
      <div className="round-title">
        <h1 ref={heading} tabIndex={-1}>{players[state.picker]} picks a clue</h1>
        <span>Board {state.board + 1} · {categories.length * values.length - state.played.length} left</span>
      </div>
      {isHostPlaying && isPickerConnected && (
        <p className="round-note">{players[state.picker]} can pick on their own device, or you can open the clue here.</p>
      )}
      <div className="host-grid">
        {categories.map(title => (
          <h2 key={title}>{title}</h2>
        ))}
        {values.map((value, row) => (
          <Fragment key={value}>
            {categories.map((title, category) => (
              <button
                key={title}
                aria-label={`${title}, ${money(value)}`}
                disabled={isPlayed(state, { category, row })}
                onClick={() => onMove({ type: 'open', category, row })}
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
