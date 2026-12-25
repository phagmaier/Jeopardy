import { useState } from 'react'
import type { GameView } from '../game/view.ts'
import type { ScoreChange } from './scoreChanges.ts'

const isOver = ({ state }: GameView) => state.final?.phase === 'result'

export function useFinish(view: GameView, changes: ScoreChange[]) {
  const [beforeEnd, setBeforeEnd] = useState(view)
  if (!isOver(view) && beforeEnd !== view) setBeforeEnd(view)
  const sawItEnd = isOver(view) && !isOver(beforeEnd) && view.step === beforeEnd.step + 1
  const isLastScoreChanging = sawItEnd && changes.some(({ step }) => step === view.step)
  return { shown: isLastScoreChanging ? beforeEnd : view, sawItEnd }
}
