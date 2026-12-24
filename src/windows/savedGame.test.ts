import { expect, test } from 'vitest'
import { type Game, stateOf } from '../game/game.ts'
import { parseGame } from './savedGame.ts'

const game: Game = {
  version: 1,
  players: ['Maya', 'Rob'],
  starter: 1,
  isHostPlaying: true,
  steps: [{ type: 'open', category: 0, row: 0, isHostPlaying: true }, { type: 'lock', player: 0 }],
}

test('a game in the middle of a clue survives saving', () => {
  expect(parseGame(JSON.stringify(game))).toEqual(game)
})

test('games already saved on the laptop stay readable', () => {
  const saved =
    '{"version":1,"players":["Maya","Rob"],"starter":0,"steps":[' +
    '{"type":"open","category":0,"row":1},{"type":"wrong","player":0},{"type":"right","player":1},{"type":"close"},' +
    '{"type":"correct","player":0,"score":100},{"type":"open","category":5,"row":4},{"type":"nobody"}]}'
  const restored = parseGame(saved)
  expect(restored?.isHostPlaying).toBe(false)
  expect(restored && stateOf(restored)).toEqual({
    scores: [100, 400],
    picker: 1,
    played: [{ category: 0, row: 1 }],
    open: { category: 5, row: 4, isHostPlaying: false, locked: [], missed: [], winner: null, answerShown: true },
  })
})

test.each([
  ['nothing saved', null],
  ['broken text', '{'],
  ['another version', JSON.stringify({ ...game, version: 2 })],
  ['a missing starter', JSON.stringify({ ...game, starter: 2 })],
  ['steps that break the rules', JSON.stringify({ ...game, steps: [{ type: 'close' }] })],
])('%s is not restored', (_, text) => {
  expect(parseGame(text)).toBeNull()
})
