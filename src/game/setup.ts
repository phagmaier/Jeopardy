import { placeDailyDoubles } from './dailyDoubles.ts'
import { type Game, MAX_PLAYERS, MIN_PLAYERS } from './game.ts'

export const MAX_NAME_LENGTH = 20

const comparable = (name: string) => name.toLocaleLowerCase()

export const hasValidPlayers = (players: string[]) =>
  players.length >= MIN_PLAYERS &&
  players.length <= MAX_PLAYERS &&
  players.every(name => name.trim() !== '') &&
  new Set(players.map(comparable)).size === players.length

export function createGame(
  entries: string[],
  starterEntry: number,
  gameNumber: number,
): { game: Game } | { problem: string } {
  const names = entries.map(entry => entry.trim())
  const players = names.filter(name => name !== '')
  if (players.length < MIN_PLAYERS) return { problem: `Enter at least ${MIN_PLAYERS} names.` }
  if (!hasValidPlayers(players)) return { problem: 'Each name has to be different.' }
  if (!names[starterEntry]) return { problem: 'Pick who starts from the names you entered.' }
  const starter = names.slice(0, starterEntry).filter(name => name !== '').length
  const dailyDoubles = placeDailyDoubles()
  return { game: { version: 1, players, starter, isHostPlaying: false, gameNumber, dailyDoubles, steps: [] } }
}
