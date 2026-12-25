import { describe, expect, test } from 'vitest'
import type { GameResult, PlayerResult, TopicTally } from './gameResult.ts'
import { championsAmong, leaderboardOf } from './leaderboard.ts'

const tally = (topic: string, right: number, missed: number): TopicTally => ({ topic, right, missed })
const player = (name: string, score: number, ...topics: TopicTally[]): PlayerResult => ({ name, score, topics })
const game = (players: PlayerResult[], options: Partial<GameResult> = {}): GameResult => ({
  id: 'game', finishedAt: 0, gameNumber: 1, rules: 'classic', length: 'full', players, ...options,
})
const recordFor = (name: string, results: GameResult[]) => leaderboardOf(results).find(record => record.name === name)

test('no results make an empty leaderboard without a champion', () => {
  expect(leaderboardOf([])).toEqual([])
  expect(championsAmong(['Maya'], [])).toEqual([])
})

test('names that differ only in capitals and spaces are counted together, under the latest spelling', () => {
  const results = [game([player('the  couch ', 400), player('Rob', 200)]), game([player('The Couch', 100), player('Rob', 300)])]
  expect(leaderboardOf(results).map(({ name, games, wins }) => ({ name, games, wins }))).toEqual([
    { name: 'Rob', games: 2, wins: 1 },
    { name: 'The Couch', games: 2, wins: 1 },
  ])
})

test('a shared win counts for every name that shares it, and names are listed by wins, then fewest games, then alphabetically', () => {
  const results = [
    game([player('Rob', 500), player('Maya', 500), player('Ana', -100)]),
    game([player('Rob', 100), player('Zoe', 100), player('Ana', 0)]),
    game([player('Maya', 0), player('Ben', -5)]),
  ]
  expect(leaderboardOf(results).map(({ name, wins, games }) => [name, wins, games])).toEqual([
    ['Maya', 2, 2],
    ['Rob', 2, 2],
    ['Zoe', 1, 1],
    ['Ben', 0, 1],
    ['Ana', 0, 2],
  ])
})

test('the best score is kept apart for each kind of rules and length, also when it is negative', () => {
  const results = [
    game([player('Maya', 4000), player('Rob', 0)]),
    game([player('Maya', 9000), player('Rob', 0)]),
    game([player('Maya', 1200), player('Rob', 0)], { length: 'short' }),
    game([player('Maya', -300), player('Rob', 0)], { rules: 'family' }),
  ]
  expect(recordFor('Maya', results)?.bestScores).toEqual([
    { rules: 'classic', length: 'full', score: 9000 },
    { rules: 'classic', length: 'short', score: 1200 },
    { rules: 'family', length: 'full', score: -300 },
  ])
})

test('accuracy combines every game and appears with the tenth answer', () => {
  const first = game([player('Maya', 0, tally('music', 4, 1), tally('NBA', 2, 2)), player('Rob', 0)])
  const second = game([player('Maya', 0, tally('music', 1, 0)), player('Rob', 0)], { rules: 'family' })
  expect(recordFor('Maya', [first])?.accuracy).toBeNull()
  expect(recordFor('Maya', [first, second])?.accuracy).toBe(0.7)
  expect(recordFor('Rob', [first, second])?.accuracy).toBeNull()
})

describe('the strongest topic', () => {
  const strongest = (...games: TopicTally[][]) =>
    recordFor('Maya', games.map(topics => game([player('Maya', 0, ...topics), player('Rob', 0)])))?.strongestTopic

  test('needs five answers, so one lucky answer doesn’t lead', () => {
    expect(strongest([tally('music', 1, 0), tally('NBA', 3, 1)])).toBeNull()
    expect(strongest([tally('music', 1, 0), tally('NBA', 3, 1)], [tally('NBA', 1, 0)])).toEqual({ topic: 'NBA', share: 0.8 })
  })

  test('is the highest share, then the most right answers, then the one answered first', () => {
    expect(strongest([tally('music', 9, 3), tally('NBA', 4, 1)])).toMatchObject({ topic: 'NBA' })
    expect(strongest([tally('music', 4, 1), tally('NBA', 8, 2)])).toMatchObject({ topic: 'NBA' })
    expect(strongest([tally('music', 4, 1), tally('NBA', 4, 1)])).toMatchObject({ topic: 'music' })
  })

  test('is never one without a right answer', () => {
    expect(strongest([tally('music', 0, 6)])).toBeNull()
  })
})

test('the best streak counts only games the name played, and a shared win keeps it going', () => {
  const won = game([player('Maya', 500), player('Rob', 100)])
  const shared = game([player('Maya', 300), player('Rob', 300)])
  const absent = game([player('Rob', 700), player('Ana', 100)])
  const lost = game([player('Maya', 0), player('Rob', 100)])
  expect(recordFor('Maya', [won, absent, shared, won, lost, won])?.longestStreak).toBe(3)
  expect(recordFor('Ana', [absent])?.longestStreak).toBe(0)
})

test('the defending champion is whoever won the game that finished last, if they’re back', () => {
  const earlier = game([player('Ana', 900), player('Rob', 100)])
  const last = game([player('Maya', 300), player('Rob', 300), player('Ana', 0)])
  expect(championsAmong(['Ana', ' maya', ''], [earlier, last])).toEqual(['maya'])
  expect(championsAmong(['Rob', 'Ana', 'Maya'], [earlier, last])).toEqual(['Rob', 'Maya'])
  expect(championsAmong(['Ana', 'Ben'], [earlier, last])).toEqual([])
})
