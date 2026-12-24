import { expect, test } from 'vitest'
import { createGame } from './setup.ts'

test('blank rows are dropped and the starter follows its name', () => {
  expect(createGame(['', ' Maya ', '', 'Rob', '', ''], 3, 7)).toMatchObject({
    game: { version: 1, players: ['Maya', 'Rob'], starter: 1, isHostPlaying: false, gameNumber: 7, steps: [] },
  })
})

test.each([
  ['fewer than two names', ['Maya', ' '], 0],
  ['the same name in different case', ['Maya', 'maya '], 0],
  ['a starter without a name', ['Maya', 'Rob', ''], 2],
])('refuses %s', (_, entries, starter) => {
  expect(createGame(entries, starter, 1)).toHaveProperty('problem')
})
