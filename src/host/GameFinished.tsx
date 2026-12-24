import { useRef } from 'react'
import { type Game, type GameState, winnersOf } from '../game/game.ts'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = { game: Game; state: GameState; onNewGame: () => void }

export function GameFinished({ game, state, onNewGame }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useFocusWhenLost(heading, game.steps.length)
  const winners = winnersOf(state).map(player => game.players[player] ?? '')
  const names = new Intl.ListFormat('en-US').format(winners)
  return (
    <>
      <h1 ref={heading} tabIndex={-1}>
        {winners.length === 1 ? `${names} wins` : `${names} share the win`}
      </h1>
      <p>Game {game.gameNumber} is marked as played.</p>
      <button className="primary" onClick={onNewGame}>
        Set up a new game
      </button>
    </>
  )
}
