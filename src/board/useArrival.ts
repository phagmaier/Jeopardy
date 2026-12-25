import { useCallback, useState } from 'react'
import type { GameView } from '../game/view.ts'
import { type Screen, type ScreenHistory, followScreen, isSameScreen, sceneOf } from './arrivals.ts'

export function useArrival({ step, state }: GameView, isConnected: boolean) {
  const screen: Screen = { step, board: state.board, scene: sceneOf(state), isConnected }
  const [history, setHistory] = useState<ScreenHistory>({ ...screen, arrival: null })
  const current = isSameScreen(history, screen) ? history : followScreen(history, screen)
  if (current !== history) setHistory(current)
  const settle = useCallback(() => setHistory(latest => ({ ...latest, arrival: null })), [])
  return { arrival: current.arrival, settle }
}
