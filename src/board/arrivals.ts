import type { Board, GameState } from '../game/game.ts'

type Scene = 'board' | 'clue' | 'final' | 'result'

export type Arrival = 'clue' | 'second-board' | 'final'
export type Screen = { step: number; board: Board; scene: Scene; isConnected: boolean }
export type ScreenHistory = Screen & { arrival: Arrival | null }

export function sceneOf({ open, final }: GameState): Scene {
  if (open) return 'clue'
  if (final) return final.phase === 'result' ? 'result' : 'final'
  return 'board'
}

export const isSameScreen = (one: Screen, other: Screen) =>
  one.step === other.step && one.scene === other.scene && one.isConnected === other.isConnected

type Sighting = Pick<Screen, 'step' | 'isConnected'>

export const isSeenLive = (before: Sighting, after: Sighting) =>
  before.isConnected && after.isConnected && after.step === before.step + 1

function arrivalBetween(before: Screen, after: Screen): Arrival | null {
  if (!isSeenLive(before, after)) return null
  if (before.scene === 'board' && after.scene === 'clue') return 'clue'
  if (before.scene === 'clue' && after.scene === 'final') return 'final'
  return after.scene === 'board' && after.board > before.board ? 'second-board' : null
}

export function followScreen(history: ScreenHistory, screen: Screen): ScreenHistory {
  const continued = history.scene === screen.scene ? history.arrival : null
  return { ...screen, arrival: arrivalBetween(history, screen) ?? continued }
}
