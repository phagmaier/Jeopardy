import type { Move } from '../game/game.ts'

export type HostControls = {
  take: (move: Move) => boolean
  undo: () => void
  chooseHostPlaying: (isHostPlaying: boolean) => void
  chooseReadingTime: (hasReadingTime: boolean) => void
  discard: () => void
}
