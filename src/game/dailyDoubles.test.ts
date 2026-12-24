import { expect, test } from 'vitest'
import { placeDailyDoubles } from './dailyDoubles.ts'

const placements = Array.from({ length: 2000 }, () => placeDailyDoubles())

test('the first board has one Daily Double and the second has two in different categories', () => {
  for (const [first, second] of placements) {
    expect(first).toHaveLength(1)
    expect(second).toHaveLength(2)
    expect(second?.[0]?.category).not.toBe(second?.[1]?.category)
  }
})

test('Daily Doubles reach every category and every row but the cheapest', () => {
  for (const board of [0, 1]) {
    const positions = placements.flatMap(boards => boards[board] ?? [])
    expect([...new Set(positions.map(({ category }) => category))].sort()).toEqual([0, 1, 2, 3, 4, 5])
    expect([...new Set(positions.map(({ row }) => row))].sort()).toEqual([1, 2, 3, 4])
  }
})
