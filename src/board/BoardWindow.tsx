import { bankGame } from '../bank/bank.ts'
import type { BankGame } from '../bank/format.ts'
import { type Game, type GameState, isBoardFinished, isLastBoard, stateOf } from '../game/game.ts'
import type { BoardSession } from '../windows/boardSession.ts'
import { useObservable } from '../windows/observable.ts'
import './board.css'
import { ClueGrid } from './ClueGrid.tsx'
import { FinalOnBoard } from './FinalOnBoard.tsx'
import { OpenClueOnBoard } from './OpenClueOnBoard.tsx'
import { ResultOnBoard } from './ResultOnBoard.tsx'
import { ScoresOnBoard } from './ScoresOnBoard.tsx'
import { useFullScreenKey } from './useFullScreenKey.ts'

export function BoardWindow({ session }: { session: BoardSession }) {
  const game = useObservable(session.game)
  useFullScreenKey()
  const content = game && bankGame(game.gameNumber)
  if (!game || !content) {
    return (
      <main className="board waiting">
        <section className="board-panel board-message">
          <h1>Trivia night</h1>
          <p>Waiting for the host to start a game</p>
          <p>Press F for full screen</p>
        </section>
      </main>
    )
  }
  const state = stateOf(game)
  return (
    <main className="board">
      <CurrentPanel game={game} state={state} content={content} />
      <ScoresOnBoard players={game.players} scores={state.scores} />
    </main>
  )
}

function CurrentPanel({ game, state, content }: { game: Game; state: GameState; content: BankGame }) {
  const { open, final, board, isFinished } = state
  const categories = content.boards[board] ?? []
  if (isFinished) return <ResultOnBoard players={game.players} state={state} />
  if (final) return <FinalOnBoard key={String(final.isOpen)} game={game} final={final} content={content.final} />
  if (open) {
    return (
      <OpenClueOnBoard
        key={`${board}-${open.category}-${open.row}-${open.stake}`}
        game={game}
        state={state}
        open={open}
        category={categories[open.category]}
      />
    )
  }
  if (isBoardFinished(state)) return <FinishedBoard state={state} />
  return <ClueGrid categories={categories} picker={game.players[state.picker] ?? ''} state={state} />
}

function FinishedBoard({ state }: { state: GameState }) {
  const isFinalNext = state.scores.some(score => score > 0)
  const next = isFinalNext ? 'The final clue is next' : 'Nobody is above $0, so there’s no final clue'
  return (
    <section className="board-panel board-message">
      <h1>{isLastBoard(state) ? 'That’s the second board' : 'That’s the first board'}</h1>
      <p>{isLastBoard(state) ? next : 'The second is next, and every clue is worth double'}</p>
    </section>
  )
}
