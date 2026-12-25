import type { Game } from '../game/game.ts'

const LOCAL_KEY = 'trivia-night:played-games'
const UNSEEN_SECOND_BOARDS_KEY = 'trivia-night:unseen-second-boards'
export const ONLINE_KEY = 'trivia-night-online:played-games'

export function parsePlayedGames(text: string | null): number[] {
  if (text === null) return []
  try {
    const played: unknown = JSON.parse(text)
    return Array.isArray(played) ? [...new Set(played.filter(number => Number.isInteger(number)))] : []
  } catch {
    return []
  }
}

export function loadPlayedGames(storageKey = LOCAL_KEY): number[] {
  try {
    return parsePlayedGames(localStorage.getItem(storageKey))
  } catch {
    return []
  }
}

function saveNumbers(numbers: number[], storageKey: string): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(numbers))
    return true
  } catch {
    return false
  }
}

export function markGamePlayed(number: number, storageKey = LOCAL_KEY): boolean {
  const played = loadPlayedGames(storageKey)
  return played.includes(number) || saveNumbers([...played, number], storageKey)
}

export const loadUnseenSecondBoards = () => loadPlayedGames(UNSEEN_SECOND_BOARDS_KEY)

function noteSecondBoard(number: number, isShort: boolean): boolean {
  const unseen = loadUnseenSecondBoards()
  const wasUnseen = unseen.includes(number)
  const isUnseen = isShort && (wasUnseen || !loadPlayedGames().includes(number))
  if (isUnseen === wasUnseen) return true
  return saveNumbers(isUnseen ? [...unseen, number] : unseen.filter(other => other !== number), UNSEEN_SECOND_BOARDS_KEY)
}

export const markGameFinished = ({ gameNumber, length }: Pick<Game, 'gameNumber' | 'length'>): boolean =>
  noteSecondBoard(gameNumber, length === 'short') && markGamePlayed(gameNumber)

export const suggestedGame = (numbers: number[], played: number[]): number | undefined =>
  numbers.find(number => !played.includes(number)) ?? numbers[0]
