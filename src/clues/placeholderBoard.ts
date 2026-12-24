import { CATEGORY_COUNT, CLUE_VALUES, type CluePosition } from '../game/game.ts'

export type Clue = { text: string; answer: string }
export type Category = { title: string; clues: Clue[] }

export const placeholderBoard: Category[] = Array.from({ length: CATEGORY_COUNT }, (_, category) => ({
  title: `Category ${category + 1}`,
  clues: CLUE_VALUES.map(value => ({
    text: `Placeholder clue ${category + 1}-${value}`,
    answer: `Placeholder answer ${category + 1}-${value}`,
  })),
}))

export function clueAt({ category, row }: CluePosition): Clue & { title: string } {
  const column = placeholderBoard[category]
  const clue = column?.clues[row]
  if (!column || !clue) throw new Error(`No clue at category ${category}, row ${row}`)
  return { title: column.title, ...clue }
}
