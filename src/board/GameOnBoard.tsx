import { Result } from '../Result.tsx'
import { type CluePosition, finalAllowance } from '../game/game.ts'
import type { GameView } from '../game/view.ts'
import { BoardGrid } from './BoardGrid.tsx'
import { ClueOnBoard } from './ClueOnBoard.tsx'
import { FinalOnBoard } from './FinalOnBoard.tsx'
import { ScoresOnBoard } from './ScoresOnBoard.tsx'
import { SecondBoardBanner } from './SecondBoardBanner.tsx'
import { useArrival } from './useArrival.ts'
import { useTileExpansion } from './useTileExpansion.ts'

type Props = {
  view: GameView
  hasBuzzers?: boolean
  isConnected?: boolean
  onPick?: (position: CluePosition) => void
}

export function GameOnBoard({ view, hasBuzzers = false, isConnected = true, onPick }: Props) {
  const { players, state, clue, isAnswerComing, writtenAnswer } = view
  const { open, final } = state
  const answerAt = isAnswerComing ? state.answerAt : null
  const { arrival, settle } = useArrival(view, isConnected)
  const isExpanding = arrival === 'clue'
  const expansion = useTileExpansion(isExpanding, settle)
  return (
    <main className="board">
      {open && clue ? (
        <>
          {isExpanding && <BoardGrid view={view} tileBehindClue={expansion.tile} />}
          <ClueOnBoard
            clue={clue}
            open={open}
            answerAt={answerAt}
            players={players}
            hasBuzzers={hasBuzzers}
            isExpanding={isExpanding}
            ref={expansion.clue}
          />
        </>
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
          isArriving={arrival === 'final'}
          onArrived={settle}
        />
      ) : (
        <>
          <BoardGrid view={view} onPick={onPick} />
          {arrival === 'second-board' && <SecondBoardBanner onEnd={settle} />}
        </>
      )}
      <ScoresOnBoard view={view} hasBuzzers={hasBuzzers} />
    </main>
  )
}
