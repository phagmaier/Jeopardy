import { expect, test } from 'vitest'
import { standingsOf } from './standings.ts'

const placesIn = (...scores: number[]) => standingsOf(scores).map(({ player, place }) => [player, place])

test('the highest score comes first, and negative scores still get a place', () => {
  expect(placesIn(-400, 9200, 0)).toEqual([[1, 1], [2, 2], [0, 3]])
})

test('equal scores share a place in setup order, and the next place is skipped', () => {
  expect(placesIn(500, 2000, 2000)).toEqual([[1, 1], [2, 1], [0, 3]])
  expect(placesIn(100, 900, 100, 300, 100, 50)).toEqual([[1, 1], [3, 2], [0, 3], [2, 3], [4, 3], [5, 6]])
})
