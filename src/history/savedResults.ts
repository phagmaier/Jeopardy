import { bankGame } from '../bank/bank.ts'
import { GAME_LENGTHS, type Game, RULES } from '../game/game.ts'
import { type GameResult, type PlayerResult, type TopicTally, resultId, resultOf } from './gameResult.ts'

const STORAGE_KEY = 'trivia-night:results'
const VERSION = 1

export type SavedResults = { results: GameResult[]; isUnreadable: boolean }

const isCount = (value: unknown) => Number.isInteger(value) && Number(value) >= 0

const isTally = ({ topic, right, missed }: TopicTally) => typeof topic === 'string' && isCount(right) && isCount(missed)

const isPlayerResult = ({ name, score, topics }: PlayerResult) =>
  typeof name === 'string' && Number.isInteger(score) && topics.every(isTally)

const isGameResult = ({ id, finishedAt, gameNumber, rules, length, players }: GameResult) =>
  typeof id === 'string' &&
  Number.isFinite(finishedAt) &&
  Number.isInteger(gameNumber) &&
  RULES.includes(rules) &&
  GAME_LENGTHS.includes(length) &&
  players.length > 0 &&
  players.every(isPlayerResult)

const UNREADABLE: SavedResults = { results: [], isUnreadable: true }

export function parseResults(text: string | null): SavedResults {
  if (text === null) return { results: [], isUnreadable: false }
  try {
    const { version, results } = JSON.parse(text) as { version: number; results: GameResult[] }
    return version === VERSION && results.every(isGameResult) ? { results, isUnreadable: false } : UNREADABLE
  } catch {
    return UNREADABLE
  }
}

export function loadResults(): SavedResults {
  try {
    return parseResults(localStorage.getItem(STORAGE_KEY))
  } catch {
    return { results: [], isUnreadable: false }
  }
}

function saveResults(results: GameResult[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, results }))
    return true
  } catch {
    return false
  }
}

export function removeResult(id: string): boolean {
  const { results, isUnreadable } = loadResults()
  return !isUnreadable && saveResults(results.filter(result => result.id !== id))
}

export const eraseResults = (): boolean => saveResults([])

export function updateSavedResult(game: Game, now: number): boolean {
  const bank = bankGame(game.gameNumber)
  const result = bank ? resultOf(game, bank, now) : null
  const { results, isUnreadable } = loadResults()
  if (isUnreadable) return result === null
  const id = resultId(game)
  const earlier = results.find(saved => saved.id === id)
  if (!result) return !earlier || saveResults(results.filter(saved => saved !== earlier))
  if (!earlier) return saveResults([...results, result])
  return saveResults(results.map(saved => (saved === earlier ? { ...result, finishedAt: earlier.finishedAt } : saved)))
}
