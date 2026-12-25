import { type CluePosition, finalAllowance } from '../game/game.ts'
import type { GameView } from '../game/view.ts'
import { BoardGrid } from './BoardGrid.tsx'
import { ClueOnBoard } from './ClueOnBoard.tsx'
import { FinalOnBoard } from './FinalOnBoard.tsx'
import { ResultOnBoard } from './ResultOnBoard.tsx'
import { ScoresOnBoard } from './ScoresOnBoard.tsx'
import { SecondBoardBanner } from './SecondBoardBanner.tsx'
import { type Cue, momentOf } from './cues.ts'
import { useArrival } from './useArrival.ts'
import { useCues } from './useCues.ts'
import { useFinish } from './useFinish.ts'
import { useScoreChanges } from './useScoreChanges.ts'
import { useTileExpansion } from './useTileExpansion.ts'

type Props = {
  view: GameView
  hasBuzzers?: boolean
  isConnected?: boolean
  onPick?: (position: CluePosition) => void
  onCue?: (cue: Cue) => void
}

export function GameOnBoard({ view, hasBuzzers = false, isConnected = true, onPick, onCue }: Props) {
  const scoreChanges = useScoreChanges(view)
  const { shown, sawItEnd } = useFinish(view, scoreChanges.changes, isConnected)
  const { players, state, clue, isAnswerComing, writtenAnswer } = shown
  const { open, final } = state
  const answerAt = isAnswerComing ? state.answerAt : null
  const { arrival, settle } = useArrival(view, isConnected)
  const isExpanding = arrival === 'clue'
  const expansion = useTileExpansion(isExpanding, settle)
  useCues(momentOf(view.step, view.state, isConnected, final?.phase === 'result'), onCue)
  if (final?.phase === 'result') {
    return <main className="board board-finished"><ResultOnBoard view={view} final={final} sawItEnd={sawItEnd} /></main>
  }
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
          <BoardGrid view={shown} onPick={onPick} />
          {arrival === 'second-board' && <SecondBoardBanner onEnd={settle} />}
        </>
      )}
      <ScoresOnBoard view={view} scoreChanges={scoreChanges} hasBuzzers={hasBuzzers} />
    </main>
  )
}
