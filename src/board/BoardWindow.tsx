import { localView } from '../bank/bank.ts'
import artwork from '../spotlight.svg'
import type { BoardSession } from '../windows/boardSession.ts'
import { useObservable } from '../windows/observable.ts'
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
  return <GameOnBoard view={localView(game, 'board')} />
}
