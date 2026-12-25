import { Fragment, type Ref } from 'react'
import { CLUE_VALUES, type CluePosition, isPlayed } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { GameView } from '../game/view.ts'
import { classNames } from './classNames.ts'

type Props = { view: GameView; onPick?: (position: CluePosition) => void; tileBehindClue?: Ref<HTMLDivElement> }

export function BoardGrid({ view: { state, categories }, onPick, tileBehindClue }: Props) {
  const isBehindClue = tileBehindClue !== undefined
  const className = classNames('board-grid', state.board === 1 && 'doubled', isBehindClue && 'behind-clue')
  return (
    <section
      className={className}
      aria-label={`Board ${state.board + 1}`}
      aria-hidden={isBehindClue}
    >
      {categories.map(title => (
        <h2 key={title}>{title}</h2>
      ))}
      {CLUE_VALUES[state.board].map((value, row) => (
        <Fragment key={value}>
          {categories.map((title, category) => {
            const isAvailable = !isPlayed(state, { category, row })
            const isOpening = state.open?.category === category && state.open.row === row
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
            ) : (
              <div key={title} ref={isOpening ? tileBehindClue : undefined} className="board-cell">{isAvailable && money(value)}</div>
            )
          })}
        </Fragment>
      ))}
    </section>
  )
}
