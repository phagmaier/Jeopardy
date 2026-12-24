const STORAGE_KEY = 'trivia-night:played-games'

export function parsePlayedGames(text: string | null): number[] {
  if (text === null) return []
  try {
    const played: unknown = JSON.parse(text)
    return Array.isArray(played) ? [...new Set(played.filter(number => Number.isInteger(number)))] : []
  } catch {
    return []
  }
}

export function loadPlayedGames(): number[] {
  try {
    return parsePlayedGames(localStorage.getItem(STORAGE_KEY))
  } catch {
    return []
  }
}

export function markGamePlayed(number: number): boolean {
  const played = loadPlayedGames()
  if (played.includes(number)) return true
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...played, number]))
    return true
  } catch {
    return false
  }
}

export const suggestedGame = (numbers: number[], played: number[]): number | undefined =>
  numbers.find(number => !played.includes(number)) ?? numbers[0]
