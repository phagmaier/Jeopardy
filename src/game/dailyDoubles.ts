import { CATEGORY_COUNT, type CluePosition, DAILY_DOUBLE_COUNTS, ROW_COUNT } from './game.ts'

const CHEAPEST_ROWS = 1

const pickBelow = (limit: number, random: () => number) => Math.floor(random() * limit)

function placeOnBoard(count: number, random: () => number): CluePosition[] {
  const categories = Array.from({ length: CATEGORY_COUNT }, (_, category) => category)
  return Array.from({ length: count }, () => ({
    category: categories.splice(pickBelow(categories.length, random), 1)[0] ?? 0,
    row: CHEAPEST_ROWS + pickBelow(ROW_COUNT - CHEAPEST_ROWS, random),
  }))
}

export const placeDailyDoubles = (random: () => number = Math.random) =>
  DAILY_DOUBLE_COUNTS.map(count => placeOnBoard(count, random))
