import type { GameOptions } from '../game/game.ts'
import { comparableName, tidyName } from '../game/setup.ts'
import { standingsOf } from '../game/standings.ts'
import type { GameResult, PlayerResult, TopicTally } from './gameResult.ts'

type Mode = Pick<GameOptions, 'rules' | 'length'>
type Appearance = Mode & { player: PlayerResult; hasWon: boolean }

export type BestScore = Mode & { score: number }
export type PlayerRecord = {
  name: string
  wins: number
  games: number
  bestScores: BestScore[]
  accuracy: number | null
  strongestTopic: { topic: string; share: number } | null
  longestStreak: number
}

export const MIN_ANSWERS = 10
export const MIN_TOPIC_ANSWERS = 5

const MODES: Mode[] = [
  { rules: 'classic', length: 'full' },
  { rules: 'classic', length: 'short' },
  { rules: 'family', length: 'full' },
  { rules: 'family', length: 'short' },
]

const nameKey = (name: string) => comparableName(tidyName(name))

const answered = ({ right, missed }: TopicTally) => right + missed

const share = (tally: TopicTally) => tally.right / answered(tally)

const winnersOf = ({ players }: GameResult): PlayerResult[] =>
  standingsOf(players.map(({ score }) => score))
    .filter(({ place }) => place === 1)
    .map(({ player }) => players[player]!)

function appearancesOf(results: GameResult[], key: string): Appearance[] {
  return results.flatMap(result => {
    const player = result.players.find(({ name }) => nameKey(name) === key)
    return player ? [{ rules: result.rules, length: result.length, player, hasWon: winnersOf(result).includes(player) }] : []
  })
}

function bestScoresIn(appearances: Appearance[]): BestScore[] {
  return MODES.flatMap(mode => {
    const scores = appearances
      .filter(({ rules, length }) => rules === mode.rules && length === mode.length)
      .map(({ player }) => player.score)
    return scores.length > 0 ? [{ ...mode, score: Math.max(...scores) }] : []
  })
}

function topicTotals(appearances: Appearance[]): TopicTally[] {
  const totals = new Map<string, TopicTally>()
  for (const { topic, right, missed } of appearances.flatMap(({ player }) => player.topics)) {
    const total = totals.get(topic) ?? { topic, right: 0, missed: 0 }
    totals.set(topic, { topic, right: total.right + right, missed: total.missed + missed })
  }
  return [...totals.values()]
}

function strongestOf(totals: TopicTally[]): PlayerRecord['strongestTopic'] {
  const [strongest] = totals
    .filter(total => answered(total) >= MIN_TOPIC_ANSWERS && total.right > 0)
    .sort((one, other) => share(other) - share(one) || other.right - one.right)
  return strongest ? { topic: strongest.topic, share: share(strongest) } : null
}

function accuracyOf(totals: TopicTally[]): number | null {
  const right = totals.reduce((sum, total) => sum + total.right, 0)
  const all = totals.reduce((sum, total) => sum + answered(total), 0)
  return all >= MIN_ANSWERS ? right / all : null
}

function longestStreakIn(appearances: Appearance[]): number {
  let longest = 0
  let current = 0
  for (const { hasWon } of appearances) {
    current = hasWon ? current + 1 : 0
    longest = Math.max(longest, current)
  }
  return longest
}

function recordOf(results: GameResult[], key: string): PlayerRecord {
  const appearances = appearancesOf(results, key)
  const totals = topicTotals(appearances)
  return {
    name: appearances.at(-1)!.player.name,
    wins: appearances.filter(({ hasWon }) => hasWon).length,
    games: appearances.length,
    bestScores: bestScoresIn(appearances),
    accuracy: accuracyOf(totals),
    strongestTopic: strongestOf(totals),
    longestStreak: longestStreakIn(appearances),
  }
}

export function leaderboardOf(results: GameResult[]): PlayerRecord[] {
  const keys = new Set(results.flatMap(({ players }) => players.map(({ name }) => nameKey(name))))
  return [...keys]
    .map(key => recordOf(results, key))
    .sort((one, other) => other.wins - one.wins || one.games - other.games || one.name.localeCompare(other.name))
}

export function championsAmong(names: string[], results: GameResult[]): string[] {
  const last = results.at(-1)
  const champions = new Set(last ? winnersOf(last).map(({ name }) => nameKey(name)) : [])
  return names.map(tidyName).filter(name => champions.has(nameKey(name)))
}
