import { useState } from 'react'
import type { GameView } from '../game/view.ts'
import { type ScoreChange, type ScoreHistory, followScores } from './scoreChanges.ts'

export function useScoreChanges({ step, state: { mark } }: GameView) {
  const [history, setHistory] = useState<ScoreHistory>({ step, changes: [] })
  const current = history.step === step ? history : followScores(history, step, mark)
  if (current !== history) setHistory(current)
  const settle = (settled: ScoreChange) =>
    setHistory(latest => ({ ...latest, changes: latest.changes.filter(change => change !== settled) }))
  return { changes: current.changes, settle }
}

export type ScoreChanges = ReturnType<typeof useScoreChanges>
