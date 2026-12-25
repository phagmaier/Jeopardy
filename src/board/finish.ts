import { isSeenLive } from './arrivals.ts'

export type Sight = { step: number; isOver: boolean; isConnected: boolean }

export const sawEnd = (lastBeforeEnd: Sight, { step, isOver }: Sight) =>
  isOver && !lastBeforeEnd.isOver && isSeenLive(lastBeforeEnd, { step, isConnected: true })
