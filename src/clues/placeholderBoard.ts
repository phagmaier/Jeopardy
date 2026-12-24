import { type Board, CATEGORY_COUNT, CLUE_VALUES, type CluePosition } from '../game/game.ts'

export type Clue = { text: string; answer: string }
export type Category = { title: string; clues: Clue[] }

function categories(board: Board): Category[] {
  return Array.from({ length: CATEGORY_COUNT }, (_, category) => {
    const number = board * CATEGORY_COUNT + category + 1
    return {
      title: `Category ${number}`,
      clues: CLUE_VALUES[board].map(value => ({
        text: `Placeholder clue ${number}-${value}`,
        answer: `Placeholder answer ${number}-${value}`,
      })),
    }
  })
}

export const placeholderBoard = [categories(0), categories(1)] as const

export const finalClue = {
  title: 'Final category',
  text: 'Placeholder final clue',
  answer: 'Placeholder final answer',
}

export function clueAt({ board, category, row }: CluePosition & { board: Board }): Clue & { title: string } {
  const column = placeholderBoard[board][category]
  const clue = column?.clues[row]
  if (!column || !clue) throw new Error(`No clue at category ${category}, row ${row}`)
  return { title: column.title, ...clue }
}
