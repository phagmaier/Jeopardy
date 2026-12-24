import type { Category } from '../bank/format.ts'
import { type GameState, boardValues, isPlayed } from '../game/game.ts'
import { money } from '../game/money.ts'
import { FittedText } from './FittedText.tsx'

type Props = { categories: Category[]; picker: string; state: GameState }

export function ClueGrid({ categories, picker, state }: Props) {
  const values = boardValues(state.board)
  return (
    <section className="board-panel board-picking">
      <header>
        <p>{picker} picks a clue</p>
        <p>{state.board === 0 ? 'First board' : 'Second board'}</p>
      </header>
      <div className="board-grid">
        {categories.map(({ title }, category) => (
          <div key={title} className="board-row">
            <h2>
              <FittedText text={title} wraps />
            </h2>
            {values.map((value, row) =>
              isPlayed(state, { category, row }) ? (
                <div key={value} className="board-cell played" />
              ) : (
                <div key={value} className="board-cell">
                  {money(value)}
                </div>
              ),
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
