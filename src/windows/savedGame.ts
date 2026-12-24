import { type Game, stateOf } from '../game/game.ts'
import { hasValidDailyDoubles, hasValidPlayers, placeDailyDoubles } from '../game/setup.ts'

const STORAGE_KEY = 'trivia-night:game'

export function parseGame(text: string | null): { game: Game; migrated: boolean } | null {
  if (text === null) return null
  try {
    const game: Game = { isHostPlaying: false, ...JSON.parse(text) }
    const isUsable = game.version === 1 && hasValidPlayers(game.players) && game.players[game.starter] !== undefined
    if (!isUsable) return null
    const migrated = game.dailyDoubles === undefined
    if (migrated) game.dailyDoubles = placeDailyDoubles(game.steps.filter(step => step.type === 'open'))
    if (!hasValidDailyDoubles(game)) return null
    stateOf(game)
    return { game, migrated }
  } catch {
    return null
  }
}

export function loadGame(role: 'host' | 'board') {
  try {
    const text = localStorage.getItem(STORAGE_KEY)
    const restored = parseGame(text)
    const canSave = role !== 'host' || !restored?.migrated || saveGame(restored.game)
    return { game: restored?.game ?? null, isUnreadable: text !== null && !restored, canSave }
  } catch {
    return { game: null, isUnreadable: false, canSave: false }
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
