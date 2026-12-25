import { afterEach, expect, test, vi } from 'vitest'
import config from '../../vite.config.ts'
import { ONLINE_KEY, markGamePlayed } from '../bank/playedGames.ts'
import { DEFAULT_OPTIONS, type Game } from '../game/game.ts'
import { saveGame } from './savedGame.ts'

const game: Game = {
  ...DEFAULT_OPTIONS,
  version: 1,
  gameNumber: 1,
  players: ['Maya', 'Rob'],
  starter: 0,
  dailyDoubles: [[{ category: 0, row: 1 }], [{ category: 1, row: 1 }, { category: 2, row: 4 }]],
  steps: [],
}

afterEach(() => vi.unstubAllGlobals())

test('the owner’s unfinished game and played marks are still found where earlier versions saved them', () => {
  const saved = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, text: string) => saved.set(key, text),
  })
  saveGame(game)
  markGamePlayed(1)
  markGamePlayed(2, ONLINE_KEY)
  expect([...saved.keys()]).toEqual(['trivia-night:game', 'trivia-night:played-games', 'trivia-night-online:played-games'])
  expect(config).toHaveProperty('preview.port', 4747)
})
