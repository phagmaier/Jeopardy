import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { stateOf } from '../src/game/game.ts'
import type { GameView } from '../src/game/view.ts'
import { createObservable } from '../src/windows/observable.ts'
import { createHostControls } from './hostControls.ts'
import type { Action } from './room/messages.ts'
import type { HostRoomView } from './room/room.ts'
import type { ConnectionView } from './roomConnection.ts'

const players = ['Maya', 'Rob']
const game: GameView = {
  players,
  isHostPlaying: false,
  step: 0,
  state: stateOf({ version: 1, gameNumber: 1, players, starter: 0, isHostPlaying: false, dailyDoubles: [[], []], steps: [] }),
  categories: [],
  clue: null,
}
const room: HostRoomView = {
  role: 'host', gameNumber: 1, starterId: 1, isHostPlaying: false, requests: [], players: [], hasStarted: true, game,
}

function hostPage() {
  const view = createObservable<ConnectionView>({ status: 'connecting', room: null, problem: null })
  const sent: Action[] = []
  const act = (action: Action) => sent.push(action) > 0
  const controls = createHostControls({ view, act })
  const receive = (changes: Partial<GameView>) => view.set({ ...view.get(), room: { ...room, game: { ...game, ...changes } } })
  receive({})
  vi.advanceTimersByTime(1000)
  return { controls, sent, receive }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

test('the second click of a double-click doesn’t switch “Host is playing too” back', () => {
  const { controls, sent, receive } = hostPage()
  controls.chooseHostPlaying(true)
  receive({ isHostPlaying: true })
  controls.chooseHostPlaying(false)
  expect(sent).toEqual([{ type: 'host-playing', isHostPlaying: true }])
})

test('the second click of a double-click doesn’t act on the screen the first one brought up', () => {
  const { controls, sent, receive } = hostPage()
  expect(controls.take({ type: 'open', category: 0, row: 0 })).toBe(true)
  receive({ step: 1 })
  expect(controls.take({ type: 'show' })).toBe(false)
  expect(sent).toHaveLength(1)
})
