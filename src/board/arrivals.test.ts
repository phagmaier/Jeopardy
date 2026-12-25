import { expect, test } from 'vitest'
import { type Screen, type ScreenHistory, followScreen } from './arrivals.ts'

const board: Screen = { step: 4, board: 0, scene: 'board', isConnected: true }
const clue: Screen = { ...board, step: 5, scene: 'clue' }
const secondBoard: Screen = { ...board, step: 6, board: 1 }
const final: Screen = { ...secondBoard, scene: 'final' }
const watch = (first: Screen, ...later: Screen[]) =>
  later.reduce<ScreenHistory>(followScreen, { ...first, arrival: null }).arrival

test('a clue that opens while the screen watches grows from its tile, and a quick buzz doesn’t cut that short', () => {
  expect(watch(board, clue)).toBe('clue')
  expect(watch(board, clue, { ...clue, step: 6 })).toBe('clue')
})

test('closing the last clue on the first board introduces the second one until a clue is picked', () => {
  expect(watch(clue, secondBoard)).toBe('second-board')
  expect(watch(clue, secondBoard, { ...secondBoard, step: 7 })).toBe('second-board')
  expect(watch(clue, secondBoard, { ...secondBoard, step: 7, scene: 'clue' })).toBe('clue')
})

test('the final makes its entrance after the last clue of either board', () => {
  expect(watch({ ...clue, board: 1 }, final)).toBe('final')
  expect(watch(clue, { ...final, board: 0 })).toBe('final')
})

test.each([
  ['closing any other clue', [clue, { ...board, step: 6 }]],
  ['a refresh on the second board', [secondBoard]],
  ['undoing the first pick of the second board', [{ ...clue, board: 1, step: 7 }, secondBoard]],
  ['a second board that began while the screen was disconnected', [{ ...clue, isConnected: false }, secondBoard]],
  ['a refresh in the final', [final]],
  ['undoing the result', [{ ...final, step: 7, scene: 'result' }, final]],
  ['a refresh in the middle of a clue', [clue]],
  ['undoing the step that closed a clue', [{ ...board, step: 6 }, clue]],
  ['steps the screen missed', [{ ...board, step: 1 }, clue]],
  ['a clue opened while the screen was disconnected', [board, { ...board, isConnected: false }, clue]],
  ['losing the connection as the clue opens', [board, { ...clue, isConnected: false }, clue]],
  ['undoing the pick straight away', [board, clue, board]],
] satisfies [string, [Screen, ...Screen[]]][])('%s goes straight to the current state', (_, [first, ...later]) => {
  expect(watch(first, ...later)).toBeNull()
})
