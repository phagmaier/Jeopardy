import type { GameState } from '../game/game.ts'

type Scene = 'board' | 'clue' | 'final' | 'result'

export type Arrival = 'clue'
export type Screen = { step: number; scene: Scene; isConnected: boolean }
export type ScreenHistory = Screen & { arrival: Arrival | null }

export function sceneOf({ open, final }: GameState): Scene {
  if (open) return 'clue'
  if (final) return final.phase === 'result' ? 'result' : 'final'
  return 'board'
}

export const isSameScreen = (one: Screen, other: Screen) =>
  one.step === other.step && one.scene === other.scene && one.isConnected === other.isConnected

const isSeenLive = (before: Screen, after: Screen) =>
  before.isConnected && after.isConnected && after.step === before.step + 1

function arrivalBetween(before: Screen, after: Screen): Arrival | null {
  if (!isSeenLive(before, after)) return null
  return before.scene === 'board' && after.scene === 'clue' ? 'clue' : null
}

export function followScreen(history: ScreenHistory, screen: Screen): ScreenHistory {
  const continued = history.scene === screen.scene ? history.arrival : null
  return { ...screen, arrival: arrivalBetween(history, screen) ?? continued }
}
