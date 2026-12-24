import { type GameState, winnersOf } from '../game/game.ts'
import { money } from '../game/money.ts'
import { FittedText } from './FittedText.tsx'

export function ResultOnBoard({ players, state }: { players: string[]; state: GameState }) {
  const winners = winnersOf(state)
  const score = money(state.scores[winners[0] ?? 0] ?? 0)
  const isShared = winners.length > 1
  return (
    <section className="board-panel board-message">
      <p>{isShared ? 'A shared win' : 'The winner'}</p>
      {isShared ? (
        <ul className="board-names winners">
          {winners.map(player => (
            <li key={player}>
              <FittedText text={players[player] ?? ''} />
            </li>
          ))}
        </ul>
      ) : (
        <h1>
          <FittedText text={players[winners[0] ?? 0] ?? ''} />
        </h1>
      )}
      <p>{isShared ? `with ${score} each` : `with ${score}`}</p>
    </section>
  )
}
