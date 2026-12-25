import type { Game } from '../game/game.ts'
import artwork from '../spotlight.svg'
import type { BoardSession } from '../windows/boardSession.ts'
import { useObservable } from '../windows/observable.ts'
import { useLocalView } from '../windows/useLocalView.ts'
import { GameOnBoard } from './GameOnBoard.tsx'
import { useFullScreenKey } from './useFullScreenKey.ts'

export function BoardWindow({ session }: { session: BoardSession }) {
  const game = useObservable(session.game)
  useFullScreenKey()
  if (!game) {
    return (
      <main className="board board-message">
        <img src={artwork} alt="Trivia Night" />
        <div>
          <h1>Waiting for the host</h1>
          <p>Move this window to the extended TV display.</p>
          <p className="fullscreen-hint">Press <kbd>F</kbd> for full screen</p>
        </div>
      </main>
    )
  }
  return <LocalGameOnBoard game={game} />
}

function LocalGameOnBoard({ game }: { game: Game }) {
  return <GameOnBoard view={useLocalView(game, 'board')} />
}
