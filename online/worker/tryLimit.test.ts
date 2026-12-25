import { expect, test } from 'vitest'
import { MOST_TRIES, TRY_WINDOW_MS, type TryWindow, countTry } from './tryLimit.ts'

const START = 1_000_000

test('tries are refused once the limit is reached, and allowed again when the minute is over', () => {
  let current: TryWindow | undefined
  for (let attempt = 0; attempt < MOST_TRIES; attempt++) current = countTry(current, START + attempt) ?? undefined
  expect(current?.tries).toBe(MOST_TRIES)
  expect(countTry(current, START + TRY_WINDOW_MS - 1)).toBeNull()
  expect(countTry(current, START + TRY_WINDOW_MS)).toEqual({ tries: 1, endsAt: START + 2 * TRY_WINDOW_MS })
})
