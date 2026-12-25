import type { Mark } from '../game/game.ts'

export type ScoreChange = Mark & { step: number }
export type ScoreHistory = { step: number; changes: ScoreChange[] }

export function followScores(history: ScoreHistory, step: number, mark: Mark | null): ScoreHistory {
  const latest = mark && step === history.step + 1 ? { ...mark, step } : null
  const earlier = history.changes.filter(change => change.step <= step && change.player !== latest?.player)
  return { step, changes: latest ? [...earlier, latest] : earlier }
}
