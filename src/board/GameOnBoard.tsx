import { Result } from '../Result.tsx'
import { type CluePosition, finalAllowance } from '../game/game.ts'
import type { GameView } from '../game/view.ts'
import { BoardGrid } from './BoardGrid.tsx'
import { ClueOnBoard } from './ClueOnBoard.tsx'
import { FinalOnBoard } from './FinalOnBoard.tsx'
import { ScoresOnBoard } from './ScoresOnBoard.tsx'

type Props = { view: GameView; hasBuzzers?: boolean; onPick?: (position: CluePosition) => void }

export function GameOnBoard({ view, hasBuzzers = false, onPick }: Props) {
  const { players, state, clue, isAnswerComing, writtenAnswer } = view
  const { open, final } = state
  const answerAt = isAnswerComing ? state.answerAt : null
  return (
    <main className="board">
      {open && clue ? (
        <ClueOnBoard clue={clue} open={open} answerAt={answerAt} players={players} hasBuzzers={hasBuzzers} />
      ) : final?.phase === 'result' ? (
        <Result final={final} players={players} scores={state.scores} />
      ) : final && clue ? (
        <FinalOnBoard
          clue={clue}
          final={final}
          allowance={finalAllowance(state)}
          answerAt={answerAt}
          players={players}
          writtenAnswer={writtenAnswer}
        />
      ) : <BoardGrid view={view} onPick={onPick} />}
      <ScoresOnBoard view={view} hasBuzzers={hasBuzzers} />
    </main>
  )
}
