import {
  CATEGORY_COUNT, CLUE_VALUES, type CluePosition, DEFAULT_OPTIONS, GAME_LENGTHS, type Game, type GameOptions, MAX_PLAYERS, MIN_PLAYERS, RULES,
  includesClue,
} from './game.ts'
import type { Look } from './looks.ts'

export const MAX_NAME_LENGTH = 20

const eligible = Array.from({ length: CATEGORY_COUNT }, (_, category) =>
  CLUE_VALUES[0].slice(1).map((_, index) => ({ category, row: index + 1 })),
).flat()

const pick = (choices: CluePosition[]) => choices[Math.floor(Math.random() * choices.length)]!

export function placeDailyDoubles(opened: CluePosition[] = []): Game['dailyDoubles'] {
  const remaining = opened.length ? eligible.filter(clue => !includesClue(opened, clue)) : eligible
  const first = pick(eligible)
  const other = pick(eligible.filter(clue => clue.category !== first.category))
  return [remaining.length ? [pick(remaining)] : [], [first, other]]
}

export function hasValidDailyDoubles({ dailyDoubles, steps }: Game) {
  const [first, second] = dailyDoubles
  if (dailyDoubles.length !== 2 || !Array.isArray(first) || !Array.isArray(second)) return false
  if (second.length !== 2 || second[0]?.category === second[1]?.category) return false
  if (!second.every(position => includesClue(eligible, position))) return false
  if (first.length === 0) {
    const opened = steps.filter(step => step.type === 'open')
    return eligible.every(position => includesClue(opened, position))
  }
  return first.length === 1 && first.every(position => includesClue(eligible, position))
}

export const hasValidOptions = ({ isHostPlaying, hasReadingTime, rules, length }: GameOptions) =>
  typeof isHostPlaying === 'boolean' && typeof hasReadingTime === 'boolean' && RULES.includes(rules) && GAME_LENGTHS.includes(length)

export const tidyName = (name: string) => name.trim().replace(/\s+/g, ' ')

export const comparableName = (name: string) => name.toLocaleLowerCase()

export const hasValidPlayers = (players: string[]) =>
  players.length >= MIN_PLAYERS &&
  players.length <= MAX_PLAYERS &&
  players.every(name => name.trim() !== '') &&
  new Set(players.map(comparableName)).size === players.length

export function createGame(
  entries: string[],
  starterEntry: number,
  gameNumber: number,
  options: Partial<GameOptions> = {},
  entryLooks?: Look[],
): { game: Game } | { problem: string } {
  const names = entries.map(entry => entry.trim())
  const players = names.filter(name => name !== '')
  if (players.length < MIN_PLAYERS) return { problem: `Enter at least ${MIN_PLAYERS} names.` }
  if (!hasValidPlayers(players)) return { problem: 'Each name has to be different.' }
  if (!names[starterEntry]) return { problem: 'Pick who starts from the names you entered.' }
  const starter = names.slice(0, starterEntry).filter(name => name !== '').length
  const looks = entryLooks && { looks: entryLooks.filter((_, entry) => names[entry] !== '') }
  return {
    game: { ...DEFAULT_OPTIONS, ...options, version: 1, gameNumber, players, ...looks, starter, dailyDoubles: placeDailyDoubles(), steps: [] },
  }
}
