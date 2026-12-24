import { bankGame } from '../bank/bank.ts'
import { type Countdown, type Game, stateOf } from '../game/game.ts'
import { hasValidPlayers } from '../game/setup.ts'

const STORAGE_KEY = 'trivia-night:game'

const BEFORE_CLUE_BANK = { isHostPlaying: false, gameNumber: 1, dailyDoubles: [] }

const isCountdown = (countdown: Countdown | undefined) =>
  countdown === undefined || (Number.isFinite(countdown?.endsAt) && Number.isFinite(countdown?.seconds))

export function parseGame(text: string | null): Game | null {
  if (text === null) return null
  try {
    const game: Game = { ...BEFORE_CLUE_BANK, ...JSON.parse(text) }
    const isUsable =
      game.version === 1 &&
      hasValidPlayers(game.players) &&
      game.players[game.starter] !== undefined &&
      Number.isInteger(game.gameNumber) &&
      isCountdown(game.countdown)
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
    const saved = parseGame(text)
    const game = saved && bankGame(saved.gameNumber) ? saved : null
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
