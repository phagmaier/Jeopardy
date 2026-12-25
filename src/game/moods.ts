import type { GameState, Mark } from './game.ts'

export type Mood = 'calm' | 'happy' | 'nervous' | 'disappointed'

export const reactionTo = ({ isRight }: Pick<Mark, 'isRight'>): Mood => (isRight ? 'happy' : 'disappointed')

const hasBetToFace = ({ open, final }: GameState, player: number) =>
  open?.dailyDouble?.player === player || (final !== null && final.phase !== 'result' && final.order.includes(player))

export function moodOf(state: GameState, player: number): Mood {
  const { open, final, mark } = state
  if (final?.phase === 'result') return final.winners.includes(player) ? 'happy' : 'calm'
  if (open?.winner === player) return 'happy'
  if (open?.missed.includes(player)) return 'disappointed'
  if (mark?.player === player) return reactionTo(mark)
  return hasBetToFace(state, player) ? 'nervous' : 'calm'
}
