import { type BankGame, gameFolder } from '../../src/bank/format.ts'

const gameFiles = import.meta.glob<BankGame>('../../bank/*/game.json', { eager: true, import: 'default' })
const pictureFiles = import.meta.glob<string>('../../bank/*/*.{jpg,jpeg,png,webp}', { import: 'default', query: '?inline' })

const games = new Map(Object.values(gameFiles).map(game => [game.number, game]))

export const gameNumbers = [...games.keys()].sort((one, other) => one - other)

export function bankGame(number: number): BankGame {
  const game = games.get(number)
  if (!game) throw new Error(`The bank has no game ${number}`)
  return game
}

export async function pictureResponse(gameNumber: number, file: string): Promise<Response> {
  const dataUrl = await pictureFiles[`../../bank/${gameFolder(gameNumber)}/${file}`]?.()
  const [, type, content] = /^data:([\w/+-]+);base64,(.+)$/.exec(dataUrl ?? '') ?? []
  if (!type || !content) throw new Error(`Game ${gameNumber} has no picture file ${file}`)
  const bytes = Uint8Array.from(atob(content), character => character.charCodeAt(0))
  return new Response(bytes, { headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=86400, immutable' } })
}
