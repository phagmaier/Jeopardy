const LOCAL_KEY = 'trivia-night:played-games'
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

export function markGamePlayed(number: number, storageKey = LOCAL_KEY): boolean {
  const played = loadPlayedGames(storageKey)
  if (played.includes(number)) return true
  try {
    localStorage.setItem(storageKey, JSON.stringify([...played, number]))
    return true
  } catch {
    return false
  }
}

export const suggestedGame = (numbers: number[], played: number[]): number | undefined =>
  numbers.find(number => !played.includes(number)) ?? numbers[0]
