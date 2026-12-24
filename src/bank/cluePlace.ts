import { CLUE_VALUES } from '../game/game.ts'
import { money } from '../game/money.ts'

export const FINAL_CLUE_PLACE = 'final clue'

export const boardPlace = (board: number) => `board ${board + 1}`

export const categoryPlace = (board: number, category: number) => `${boardPlace(board)}, category ${category + 1}`

export const cluePlace = (board: number, category: number, row: number) =>
  `${categoryPlace(board, category)}, ${money((CLUE_VALUES[row] ?? 0) * (board + 1))}`
