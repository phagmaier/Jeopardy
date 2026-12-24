import type { BankGame } from './format.ts'

const gameFiles = import.meta.glob<BankGame>('/bank/*/game.json', { eager: true, import: 'default' })
const pictureUrls = import.meta.glob<string>('/bank/*/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
  query: '?url',
})

const games = new Map(Object.values(gameFiles).map(game => [game.number, game]))

export const gameNumbers = [...games.keys()].sort((one, other) => one - other)

export const bankGame = (number: number): BankGame | undefined => games.get(number)

export function pictureUrl(gameNumber: number, file: string): string {
  const url = pictureUrls[`/bank/game-${String(gameNumber).padStart(2, '0')}/${file}`]
  if (url === undefined) throw new Error(`Game ${gameNumber} has no picture file ${file}`)
  return url
}
