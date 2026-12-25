import { useState } from 'react'
import type { GameView } from '../game/view.ts'
import { type Sight, sawEnd } from './finish.ts'
import type { ScoreChange } from './scoreChanges.ts'

export function useFinish(view: GameView, changes: ScoreChange[], isConnected: boolean) {
  const sight: Sight = { step: view.step, isOver: view.state.final?.phase === 'result', isConnected }
  const [beforeEnd, setBeforeEnd] = useState({ view, sight })
  const isOutdated = beforeEnd.view !== view || beforeEnd.sight.isConnected !== isConnected
  if (!sight.isOver && isOutdated) setBeforeEnd({ view, sight })
  const sawItEnd = sawEnd(beforeEnd.sight, sight)
  const isLastScoreChanging = sawItEnd && changes.some(({ step }) => step === view.step)
  return { shown: isLastScoreChanging ? beforeEnd.view : view, sawItEnd }
}
