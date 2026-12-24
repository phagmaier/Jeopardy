import { expect, test } from 'vitest'
import { parsePlayedGames, suggestedGame } from './playedGames.ts'

test.each([
  ['the first unplayed game', [1, 2, 3], [1], 2],
  ['a skipped game before later ones', [1, 2, 3], [2], 1],
  ['the first game once all are played', [1, 2, 3], [3, 1, 2], 1],
  ['nothing from an empty bank', [], [], undefined],
])('suggests %s', (_, numbers, played, suggested) => {
  expect(suggestedGame(numbers, played)).toBe(suggested)
})

test.each([
  ['nothing saved', null, []],
  ['broken text', '[1,', []],
  ['something other than a list', '{"1":true}', []],
  ['a list with other values in it', '[1,"2",null,3,1]', [1, 3]],
])('reads %s', (_, text, played) => {
  expect(parsePlayedGames(text)).toEqual(played)
})
