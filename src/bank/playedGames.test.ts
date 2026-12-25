import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { loadPlayedGames, loadUnseenSecondBoards, markGameFinished, parsePlayedGames, suggestedGame } from './playedGames.ts'

beforeEach(() => {
  const saved = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, text: string) => saved.set(key, text),
  })
})

afterEach(() => vi.unstubAllGlobals())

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

test('a second board stays unseen after one-board games, until its game is finished in full', () => {
  const finish = (length: 'full' | 'short', gameNumber = 3) => markGameFinished({ gameNumber, length })
  finish('short')
  finish('short')
  finish('full', 4)
  expect([loadPlayedGames(), loadUnseenSecondBoards()]).toEqual([[3, 4], [3]])
  finish('full')
  finish('short')
  expect([loadPlayedGames(), loadUnseenSecondBoards()]).toEqual([[3, 4], []])
})
