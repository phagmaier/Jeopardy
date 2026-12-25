import type { Game } from '../game/game.ts'
import { type Audience, type GameView, viewOf } from '../game/view.ts'
import { type BankGame, gameFolder } from './format.ts'

const gameFiles = import.meta.glob<BankGame>('/bank/*/game.json', { eager: true, import: 'default' })
const pictureUrls = import.meta.glob<string>('/bank/*/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
  query: '?url',
})

const games = new Map(Object.values(gameFiles).map(game => [game.number, game]))

export const gameNumbers = [...games.keys()].sort((one, other) => one - other)

export const bankGame = (number: number): BankGame | undefined => games.get(number)

function pictureUrl(gameNumber: number, file: string): string {
  const url = pictureUrls[`/bank/${gameFolder(gameNumber)}/${file}`]
  if (url === undefined) throw new Error(`Game ${gameNumber} has no picture file ${file}`)
  return url
}

export function localView(game: Game, audience: Audience, now: number): GameView {
  const { gameNumber } = game
  const bank = bankGame(gameNumber)
  if (!bank) throw new Error(`The bank has no game ${gameNumber}`)
  return viewOf(game, bank, audience, now, ({ file, description }) => ({
    url: pictureUrl(gameNumber, file),
    description,
    credit: null,
  }))
}
