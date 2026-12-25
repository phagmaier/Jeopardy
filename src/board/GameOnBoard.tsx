import type { CluePosition } from '../game/game.ts'
import type { GameView } from '../game/view.ts'
import { BoardGrid } from './BoardGrid.tsx'
import { ClueOnBoard } from './ClueOnBoard.tsx'
import { FinalOnBoard } from './FinalOnBoard.tsx'
import { ResultOnBoard } from './ResultOnBoard.tsx'
import { ScoresOnBoard } from './ScoresOnBoard.tsx'
import { useFinish } from './useFinish.ts'
import { useScoreChanges } from './useScoreChanges.ts'

type Props = { view: GameView; hasBuzzers?: boolean; onPick?: (position: CluePosition) => void }

export function GameOnBoard({ view, hasBuzzers = false, onPick }: Props) {
  const scoreChanges = useScoreChanges(view)
  const { shown, sawItEnd } = useFinish(view, scoreChanges.changes)
  const { players, state, clue, isAnswerComing, writtenAnswer } = shown
  const { open, final } = state
  const answerAt = isAnswerComing ? state.answerAt : null
  if (final?.phase === 'result') {
    return <main className="board board-finished"><ResultOnBoard view={view} final={final} sawItEnd={sawItEnd} /></main>
  }
  return (
    <main className="board">
      {open && clue ? (
        <ClueOnBoard clue={clue} open={open} answerAt={answerAt} players={players} hasBuzzers={hasBuzzers} />
      ) : final && clue ? (
        <FinalOnBoard clue={clue} final={final} answerAt={answerAt} players={players} writtenAnswer={writtenAnswer} />
      ) : <BoardGrid view={shown} onPick={onPick} />}
      <ScoresOnBoard view={view} scoreChanges={scoreChanges} hasBuzzers={hasBuzzers} />
    </main>
  )
}
