import { expect, test } from 'vitest'
import { type Sight, sawEnd } from './finish.ts'

const scoring: Sight = { step: 80, isOver: false, isConnected: true }
const result: Sight = { step: 81, isOver: true, isConnected: true }

test('the last mark is held on screen before the podium, even if the connection drops during the hold', () => {
  expect(sawEnd(scoring, result)).toBe(true)
  expect(sawEnd(scoring, { ...result, isConnected: false })).toBe(true)
})

test.each<[string, Sight, Sight]>([
  ['a screen that was disconnected when the last answer was marked', { ...scoring, isConnected: false }, result],
  ['a refresh after the end', result, result],
  ['steps the screen missed', { ...scoring, step: 78 }, result],
  ['any earlier mark', { ...scoring, step: 79 }, scoring],
])('%s gets no hold and no entrance', (_, before, now) => {
  expect(sawEnd(before, now)).toBe(false)
})
