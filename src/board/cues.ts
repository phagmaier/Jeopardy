import type { GameState, Mark } from '../game/game.ts'
import { isSeenLive } from './arrivals.ts'

export type Cue = 'buzz' | 'right' | 'wrong' | 'victory'
export type Moment = {
  step: number
  isConnected: boolean
  namesInLine: number
  mark: Mark | null
  isOver: boolean
  isPodiumShown: boolean
}
export type CueHistory = Moment & { cue: Cue | null; isVictoryDue: boolean }

export function momentOf(step: number, { open, final, mark }: GameState, isConnected: boolean, isPodiumShown: boolean): Moment {
  const namesInLine = open ? open.locked.length + (open.buzzed === null ? 0 : 1) : 0
  return { step, isConnected, namesInLine, mark, isOver: final?.phase === 'result', isPodiumShown }
}

export const firstMoment = (moment: Moment): CueHistory => ({ ...moment, cue: null, isVictoryDue: false })

function cueForStep(before: Moment, { mark, namesInLine }: Moment): Cue | null {
  if (mark) return mark.isRight ? 'right' : 'wrong'
  return namesInLine > before.namesInLine ? 'buzz' : null
}

export function followCues(history: CueHistory, moment: Moment): CueHistory {
  const isLive = isSeenLive(history, moment)
  const isStillDue = history.isVictoryDue && moment.step === history.step
  const isVictoryDue = moment.isOver && (isLive || isStillDue)
  if (isVictoryDue && moment.isPodiumShown) return { ...moment, cue: 'victory', isVictoryDue: false }
  return { ...moment, cue: isLive ? cueForStep(history, moment) : null, isVictoryDue }
}
