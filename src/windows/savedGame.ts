import { type Game, stateOf } from '../game/game.ts'
import { hasValidPlayers } from '../game/setup.ts'

const STORAGE_KEY = 'trivia-night:game'

export function parseGame(text: string | null): Game | null {
  if (text === null) return null
  try {
    const game: Game = { isHostPlaying: false, ...JSON.parse(text) }
    const isUsable = game.version === 1 && hasValidPlayers(game.players) && game.players[game.starter] !== undefined
    if (!isUsable) return null
    stateOf(game)
    return game
  } catch {
    return null
  }
}

export function loadGame(): { game: Game | null; isUnreadable: boolean } {
  try {
    const text = localStorage.getItem(STORAGE_KEY)
    const game = parseGame(text)
    return { game, isUnreadable: text !== null && game === null }
  } catch {
    return { game: null, isUnreadable: false }
  }
}

export function saveGame(game: Game | null): boolean {
  try {
    if (game) localStorage.setItem(STORAGE_KEY, JSON.stringify(game))
    else localStorage.removeItem(STORAGE_KEY)
    return true
  } catch {
    return false
  }
}
