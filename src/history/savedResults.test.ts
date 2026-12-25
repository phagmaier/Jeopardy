import { expect, test } from 'vitest'
import type { GameResult } from './gameResult.ts'
import { parseResults } from './savedResults.ts'

const result: GameResult = {
  id: 'friday',
  finishedAt: 1_800_000_000_000,
  gameNumber: 3,
  rules: 'family',
  length: 'short',
  players: [
    { name: 'Maya', score: -400, topics: [{ topic: 'music', right: 1, missed: 2 }] },
    { name: 'Rob', score: 0, topics: [] },
  ],
}
const savedWith = (changes: object) => JSON.stringify({ version: 1, results: [result, { ...result, ...changes }] })

test('saved results are read back, and none saved is an empty list', () => {
  expect(parseResults(JSON.stringify({ version: 1, results: [result] }))).toEqual({ results: [result], isUnreadable: false })
  expect(parseResults(null)).toEqual({ results: [], isUnreadable: false })
})

test.each([
  ['broken text', '{"version":1,'],
  ['empty text', ''],
  ['something else', 'null'],
  ['a later version', JSON.stringify({ version: 2, results: [result] })],
  ['no list', JSON.stringify({ version: 1 })],
  ['a result that isn’t one', JSON.stringify({ version: 1, results: [null] })],
  ['unknown rules', savedWith({ rules: 'house' })],
  ['a missing date', savedWith({ finishedAt: undefined })],
  ['no names', savedWith({ players: [] })],
  ['a score saved as text', savedWith({ players: [{ ...result.players[0], score: '400' }] })],
  ['a negative count', savedWith({ players: [{ ...result.players[0], topics: [{ topic: 'music', right: -1, missed: 0 }] }] })],
])('%s counts as unreadable instead of being partly used', (_, text) => {
  expect(parseResults(text)).toEqual({ results: [], isUnreadable: true })
})
