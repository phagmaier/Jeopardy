import { expect, test, vi } from 'vitest'
import { type Look, usualLooks } from './looks.ts'
import { createGame } from './setup.ts'

test('blank rows are dropped and the starter follows its name', () => {
  expect(createGame(['', ' Maya ', '', 'Rob', '', ''], 3, 7)).toMatchObject({
    game: { players: ['Maya', 'Rob'], starter: 1, gameNumber: 7 },
  })
})

test('each look follows its name when blank rows are dropped', () => {
  const [first, blank, last] = usualLooks(3)
  const looks: Look[] = [{ ...first!, avatar: 'cat' }, blank!, last!]
  expect(createGame(['Maya', ' ', 'Rob'], 0, 1, {}, looks)).toMatchObject({
    game: { players: ['Maya', 'Rob'], looks: [{ avatar: 'cat', color: 'violet' }, last] },
  })
})

test('setup randomizes one Daily Double then two in distinct categories, never in the cheapest row', () => {
  const random = vi.spyOn(Math, 'random')
  try {
    const placements = [0, 0.999999].map(draw => {
      random.mockReturnValue(draw)
      const result = createGame(['Maya', 'Rob'], 0, 1)
      if ('problem' in result) throw new Error(result.problem)
      const [first, second] = result.game.dailyDoubles
      expect(first).toHaveLength(1)
      expect(second).toHaveLength(2)
      expect(new Set(second.map(clue => clue.category)).size).toBe(2)
      for (const { category, row } of [...first, ...second]) {
        expect([0, 1, 2, 3, 4, 5]).toContain(category)
        expect([1, 2, 3, 4]).toContain(row)
      }
      return result.game.dailyDoubles
    })
    expect(placements[0]).not.toEqual(placements[1])
  } finally {
    random.mockRestore()
  }
})

test('the host can join before the first pick', () => {
  const result = createGame(['Maya', 'Rob'], 0, 1, { isHostPlaying: true })
  expect(result).toMatchObject({ game: { isHostPlaying: true } })
})

test.each([
  ['fewer than two names', ['Maya', ' '], 0],
  ['the same name in different case', ['Maya', 'maya '], 0],
  ['a starter without a name', ['Maya', 'Rob', ''], 2],
])('refuses %s', (_, entries, starter) => {
  expect(createGame(entries, starter, 1)).toHaveProperty('problem')
})
