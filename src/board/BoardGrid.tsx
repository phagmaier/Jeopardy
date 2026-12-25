import { Fragment } from 'react'
import { CLUE_VALUES, type CluePosition, isPlayed } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { GameView } from '../game/view.ts'

type Props = { view: GameView; onPick?: (position: CluePosition) => void }

export function BoardGrid({ view: { state, categories }, onPick }: Props) {
  return (
    <section className="board-grid" aria-label={`Board ${state.board + 1}`}>
      {categories.map(title => (
        <h2 key={title}>{title}</h2>
      ))}
      {CLUE_VALUES[state.board].map((value, row) => (
        <Fragment key={value}>
          {categories.map((title, category) => {
            const isAvailable = !isPlayed(state, { category, row })
            return isAvailable && onPick ? (
              <button
                key={title}
                type="button"
                className="board-cell"
                aria-label={`${title}, ${money(value)}`}
                onClick={() => onPick({ category, row })}
              >
                {money(value)}
              </button>
            ) : <div key={title} className="board-cell">{isAvailable && money(value)}</div>
          })}
        </Fragment>
      ))}
    </section>
  )
}
