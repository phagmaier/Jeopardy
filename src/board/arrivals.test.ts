import { expect, test } from 'vitest'
import { type Screen, type ScreenHistory, followScreen } from './arrivals.ts'

const board: Screen = { step: 4, scene: 'board', isConnected: true }
const clue: Screen = { step: 5, scene: 'clue', isConnected: true }
const watch = (first: Screen, ...later: Screen[]) =>
  later.reduce<ScreenHistory>(followScreen, { ...first, arrival: null }).arrival

test('a clue that opens while the screen watches grows from its tile, and a quick buzz doesn’t cut that short', () => {
  expect(watch(board, clue)).toBe('clue')
  expect(watch(board, clue, { ...clue, step: 6 })).toBe('clue')
})

test.each([
  ['a refresh in the middle of a clue', [clue]],
  ['undoing the step that closed a clue', [{ ...board, step: 6 }, clue]],
  ['steps the screen missed', [{ ...board, step: 1 }, clue]],
  ['a clue opened while the screen was disconnected', [board, { ...board, isConnected: false }, clue]],
  ['losing the connection as the clue opens', [board, { ...clue, isConnected: false }, clue]],
  ['undoing the pick straight away', [board, clue, board]],
] satisfies [string, [Screen, ...Screen[]]][])('%s goes straight to the current state', (_, [first, ...later]) => {
  expect(watch(first, ...later)).toBeNull()
})
