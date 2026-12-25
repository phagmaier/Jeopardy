import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { type Game, undoStep } from '../game/game.ts'
import { loadResults } from '../history/savedResults.ts'
import { MAYA, ROB, SAMPLE_GAME, newGame, playToTheEnd } from '../history/sampleGame.ts'
import { createHostSession } from './hostSession.ts'
import { saveGame } from './savedGame.ts'

const RESULTS_KEY = 'trivia-night:results'
const finished = playToTheEnd(newGame(), {
  marks: ({ row }) => [{ type: 'right', player: row === 0 ? MAYA : ROB }],
  dailyDouble: { amount: 500, isRight: true },
  final: {},
})
const almostFinished = undoStep(finished)

let saved: Map<string, string>
let isStorageFull: boolean

beforeEach(() => {
  saved = new Map()
  isStorageFull = false
  vi.useFakeTimers({ now: 1_800_000_000_000 })
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('navigator', { locks: { request: (_name: string, _options: object, run: () => unknown) => run() } })
  vi.stubGlobal('BroadcastChannel', class { postMessage() {} })
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, text: string) => {
      if (isStorageFull && key === RESULTS_KEY) throw new Error('Storage is full')
      saved.set(key, text)
    },
    removeItem: (key: string) => saved.delete(key),
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function openHostWindow(game?: Game) {
  const session = createHostSession()
  const wait = () => vi.advanceTimersByTime(1000)
  const areResultsCurrent = () => {
    const view = session.view.get()
    return view.status === 'running' && view.areResultsCurrent
  }
  const act = (change: () => void) => {
    wait()
    change()
  }
  if (game) act(() => session.start(game))
  return {
    areResultsCurrent,
    start: (next: Game) => act(() => session.start(next)),
    finish: (type: 'right' | 'wrong' = 'wrong') => act(() => session.take({ type, player: ROB })),
    undo: () => act(session.undo),
    discard: () => act(session.discard),
  }
}

test.each(['right', 'wrong'] as const)('the host can go straight back to the board after marking the last player %s', type => {
  const host = createHostSession()
  host.start({ ...newGame(), steps: [{ type: 'open', category: 0, row: 0 }, { type: 'wrong', player: MAYA }] })
  vi.advanceTimersByTime(1000)
  expect(host.take({ type, player: ROB })).toBe(true)
  expect(host.take({ type: 'close' })).toBe(true)
  expect(host.take({ type: 'open', category: 1, row: 0 })).toBe(false)
})

test.each(['nobody', 'show'] as const)('the host can close immediately after %s with no answers to score', type => {
  const host = createHostSession()
  const isHostPlaying = type === 'show'
  host.start({ ...newGame(), isHostPlaying, steps: [{ type: 'open', category: 0, row: 0, isHostPlaying }] })
  vi.advanceTimersByTime(1000)
  expect(host.take({ type })).toBe(true)
  expect(host.take({ type: 'close' })).toBe(true)
})

test('a double-click on “Show the answer” doesn’t mark the first name', () => {
  const host = createHostSession()
  host.start({ ...newGame(), isHostPlaying: true, steps: [{ type: 'open', category: 0, row: 0, isHostPlaying: true }, { type: 'lock', player: MAYA }] })
  vi.advanceTimersByTime(1000)
  expect(host.take({ type: 'show' })).toBe(true)
  expect(host.take({ type: 'right', player: MAYA })).toBe(false)
  vi.advanceTimersByTime(500)
  expect(host.take({ type: 'right', player: MAYA })).toBe(true)
  expect(host.take({ type: 'close' })).toBe(true)
})

const savedScores = () => loadResults().results.map(({ players }) => players.map(({ score }) => score))

test('finishing a game adds one result, and setting up a new game keeps it', () => {
  const host = openHostWindow(almostFinished)
  expect(loadResults().results).toEqual([])
  host.finish()
  expect(savedScores()).toHaveLength(1)
  host.discard()
  expect(savedScores()).toHaveLength(1)
})

test('undoing the finish removes the result, and finishing again puts the new one in its place', () => {
  const placed = undoStep(almostFinished)
  const host = openHostWindow({ ...placed, steps: [...placed.steps, { type: 'bet', amount: 100 }] })
  host.finish('right')
  const [[, won]] = savedScores() as [number[]]
  host.undo()
  expect(savedScores()).toEqual([])
  host.finish('wrong')
  expect(savedScores()).toHaveLength(1)
  expect(savedScores()[0]![ROB]).toBe(won! - 200)
})

test('refreshing the finished screen changes nothing', () => {
  openHostWindow(almostFinished).finish()
  const before = saved.get(RESULTS_KEY)
  vi.advanceTimersByTime(60_000)
  openHostWindow()
  expect(saved.get(RESULTS_KEY)).toBe(before)
})

test('playing the same game number again is a new result', () => {
  const host = openHostWindow(almostFinished)
  host.finish()
  host.discard()
  host.start(almostFinished)
  host.finish()
  expect(loadResults().results.map(({ gameNumber }) => gameNumber)).toEqual([SAMPLE_GAME, SAMPLE_GAME])
})

test('an abandoned game leaves no result', () => {
  const host = openHostWindow(almostFinished)
  host.discard()
  expect(loadResults().results).toEqual([])
})

test.each([
  ['unfinished', almostFinished],
  ['on its finished screen', finished],
])('a game saved %s by an earlier version is counted once', (_, older) => {
  saveGame(older)
  const host = openHostWindow()
  if (older === almostFinished) host.finish()
  openHostWindow()
  expect(loadResults().results).toHaveLength(1)
  host.undo()
  expect(loadResults().results).toEqual([])
  host.finish()
  expect(loadResults().results).toHaveLength(1)
})

test('damaged results are left alone while a game is played, finished and undone', () => {
  saved.set(RESULTS_KEY, '{"version":1,"results":[')
  const host = openHostWindow(almostFinished)
  expect(host.areResultsCurrent()).toBe(true)
  host.finish()
  expect(host.areResultsCurrent()).toBe(false)
  host.undo()
  expect(host.areResultsCurrent()).toBe(true)
  host.finish()
  expect(saved.get(RESULTS_KEY)).toBe('{"version":1,"results":[')
  expect(saved.get('trivia-night:played-games')).toBe(JSON.stringify([SAMPLE_GAME]))
})

test('a result that can’t be saved is reported and doesn’t stop the game', () => {
  isStorageFull = true
  const host = openHostWindow(almostFinished)
  host.finish()
  expect(host.areResultsCurrent()).toBe(false)
  isStorageFull = false
  openHostWindow()
  expect(loadResults().results).toHaveLength(1)
})
