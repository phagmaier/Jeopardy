import type { Board, CluePosition } from '../game/game.ts'
import type { BankGame, Category, Clue } from './format.ts'

const gameFiles = import.meta.glob<BankGame>('/bank/*/game.json', { eager: true, import: 'default' })
const pictureUrls = import.meta.glob<string>('/bank/*/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
  query: '?url',
})

const games = new Map(Object.values(gameFiles).map(game => [game.number, game]))

export const gameNumbers = [...games.keys()].sort((one, other) => one - other)

export const bankGame = (number: number): BankGame | undefined => games.get(number)

function requiredGame(number: number): BankGame {
  const game = bankGame(number)
  if (!game) throw new Error(`The bank has no game ${number}`)
  return game
}

export const categoriesOf = (gameNumber: number, board: Board): Category[] => requiredGame(gameNumber).boards[board]

export const finalClueOf = (gameNumber: number) => requiredGame(gameNumber).final

export function clueAt(gameNumber: number, { board, category, row }: CluePosition & { board: Board }): { title: string; clue: Clue } {
  const column = categoriesOf(gameNumber, board)[category]
  const clue = column?.clues[row]
  if (!column || !clue) throw new Error(`Game ${gameNumber} has no clue at category ${category}, row ${row}`)
  return { title: column.title, clue }
}

export function pictureUrl(gameNumber: number, file: string): string {
  const url = pictureUrls[`/bank/game-${String(gameNumber).padStart(2, '0')}/${file}`]
  if (url === undefined) throw new Error(`Game ${gameNumber} has no picture file ${file}`)
  return url
}
