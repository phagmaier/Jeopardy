import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { DEFAULT_OPTIONS, type Step, stateOf } from '../src/game/game.ts'
import { usualLooks } from '../src/game/looks.ts'
import type { GameView } from '../src/game/view.ts'
import { createObservable } from '../src/windows/observable.ts'
import { createHostControls } from './hostControls.ts'
import type { Action } from './room/messages.ts'
import type { HostRoomView } from './room/room.ts'
import type { ConnectionView } from './roomConnection.ts'

const players = ['Maya', 'Rob']
const dailyDouble = { category: 0, row: 1 }
const stateAfter = (...steps: Step[]) =>
  stateOf({ ...DEFAULT_OPTIONS, version: 1, gameNumber: 1, players, starter: 0, dailyDoubles: [[dailyDouble], []], steps })
const game: GameView = {
  players,
  looks: usualLooks(players.length),
  isHostPlaying: false, hasReadingTime: false,
  step: 0,
  state: stateAfter(),
  categories: [],
  clue: null,
  isAnswerComing: false,
  writtenAnswer: null,
  awards: [],
}
const room: HostRoomView = {
  role: 'host', gameNumber: 1, starterId: 1, isHostPlaying: false, hasReadingTime: false, rules: 'classic', length: 'full', requests: [], players: [], hasStarted: true, game,
  revision: 0, hostRevision: 0, finalEntries: [], isHostConnected: true, hasLostGame: false,
}

function hostPage() {
  const view = createObservable<ConnectionView>({ status: 'connecting', room: null, problem: null })
  const sent: Action[] = []
  const act = (action: Action) => sent.push(action) > 0
  const controls = createHostControls({ view, act })
  const receive = (changes: Partial<HostRoomView>) => view.set({ ...view.get(), room: { ...room, ...changes } })
  receive({})
  vi.advanceTimersByTime(1000)
  return { controls, sent, receive }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

test('the second click of a double-click doesn’t switch “Host is playing too” back', () => {
  const { controls, sent, receive } = hostPage()
  controls.chooseHostPlaying(true)
  receive({ game: { ...game, isHostPlaying: true } })
  controls.chooseHostPlaying(false)
  expect(sent).toEqual([{ type: 'host-playing', isHostPlaying: true }])
})

test('the second click of a double-click doesn’t switch “Reading time” back', () => {
  const { controls, sent, receive } = hostPage()
  controls.chooseReadingTime(true)
  receive({ game: { ...game, hasReadingTime: true } })
  controls.chooseReadingTime(false)
  expect(sent).toEqual([{ type: 'reading-time', hasReadingTime: true }])
})

test('the second click of a double-click doesn’t act on the screen the first one brought up', () => {
  const { controls, sent, receive } = hostPage()
  expect(controls.take({ type: 'open', category: 0, row: 0 })).toBe(true)
  receive({ revision: 1, hostRevision: 1 })
  expect(controls.take({ type: 'show' })).toBe(false)
  expect(sent).toHaveLength(1)
})

test('right after a buzz the host can still mark a name, but can’t show the answer by accident', () => {
  const { controls, sent, receive } = hostPage()
  receive({ revision: 3, hostRevision: 3 })
  vi.advanceTimersByTime(1000)
  receive({ revision: 4, hostRevision: 3 })
  for (const type of ['nobody', 'show'] as const) expect(controls.take({ type })).toBe(false)
  expect(controls.take({ type: 'wrong', player: 1 })).toBe(true)
  expect(sent).toEqual([{ type: 'move', after: 4, move: { type: 'wrong', player: 1 } }])
  vi.advanceTimersByTime(1000)
  expect(controls.take({ type: 'nobody' })).toBe(true)
})

test('a playing host can lock in one name straight after another', () => {
  const { controls, sent, receive } = hostPage()
  receive({ revision: 2, hostRevision: 2 })
  expect(controls.take({ type: 'lock', player: 0 })).toBe(true)
  expect(sent).toHaveLength(1)
})

test.each([
  [{ type: 'right', player: 0 }],
  [{ type: 'nobody' }],
] satisfies [Step][])('the host can return to the board as soon as the room confirms %j', step => {
  const { controls, sent, receive } = hostPage()
  const state = stateAfter({ type: 'open', category: 0, row: 0 }, step)
  receive({ revision: 2, hostRevision: 2, game: { ...game, state } })
  controls.take({ type: 'close' })
  expect(sent).toEqual([{ type: 'move', after: 2, move: { type: 'close' } }])
})

test('a click meant for the board or the countdown doesn’t act on the screen that replaces it', () => {
  const { controls, sent, receive } = hostPage()
  const opened = { ...game, state: stateAfter({ type: 'open', category: 0, row: 0 }) }
  receive({ revision: 1, game: opened })
  expect(controls.take({ type: 'right', player: 0 })).toBe(false)
  vi.advanceTimersByTime(1000)
  receive({ revision: 2, hostRevision: 2, game: { ...opened, isAnswerComing: true } })
  vi.advanceTimersByTime(3000)
  receive({ revision: 2, hostRevision: 2, game: opened })
  expect(controls.take({ type: 'right', player: 0 })).toBe(false)
  vi.advanceTimersByTime(1000)
  expect(controls.take({ type: 'right', player: 0 })).toBe(true)
  expect(sent).toHaveLength(1)
})

test('a click meant for the Daily Double bet form doesn’t mark the picker when their own bet lands first', () => {
  const { controls, sent, receive } = hostPage()
  const picked: Step = { type: 'open', ...dailyDouble }
  receive({ revision: 1, hostRevision: 1, game: { ...game, state: stateAfter(picked) } })
  vi.advanceTimersByTime(1000)
  receive({ revision: 2, hostRevision: 1, game: { ...game, state: stateAfter(picked, { type: 'bet', amount: 500 }) } })
  expect(controls.take({ type: 'right', player: 0 })).toBe(false)
  vi.advanceTimersByTime(1000)
  expect(controls.take({ type: 'right', player: 0 })).toBe(true)
  expect(sent).toHaveLength(1)
})

test('the second click of a double-click doesn’t show the next name’s bet and answer', () => {
  const { controls, sent, receive } = hostPage()
  controls.take({ type: 'right', player: 0 })
  receive({ revision: 1, hostRevision: 1 })
  controls.showEntry()
  expect(sent).toHaveLength(1)
  vi.advanceTimersByTime(1000)
  controls.showEntry()
  expect(sent.at(-1)).toEqual({ type: 'show-entry', after: 1 })
})
