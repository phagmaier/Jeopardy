import { expect, test } from 'vitest'
import type { BankGame, Category } from '../bank/format.ts'
import { type Game, makeMove } from './game.ts'
import { onDeviceClock, pictureOnShow, viewOf } from './view.ts'

const picture = { file: 'picture.jpg', description: '', author: '', license: '', source: '' }
const categories: Category[] = Array.from({ length: 6 }, (_, category) => ({
  topic: 'NBA',
  title: `Category ${category}`,
  clues: Array.from({ length: 5 }, () => ({ text: '', answer: '', accept: [], source: '', checked: '', picture })),
}))
const bank: BankGame = { number: 1, boards: [categories, categories], final: { topic: 'NBA', title: '', clue: categories[0]!.clues[0]! } }
const newGame: Game = {
  version: 1,
  gameNumber: 1,
  players: ['Maya', 'Rob'],
  starter: 0,
  isHostPlaying: false,
  dailyDoubles: [[{ category: 0, row: 1 }], [{ category: 1, row: 1 }, { category: 2, row: 4 }]],
  steps: [],
}

test('a Daily Double’s picture stays hidden until the bet is placed', () => {
  const opened = makeMove(newGame, { type: 'open', category: 0, row: 1 }, 0)
  expect(pictureOnShow(opened, bank)).toBeNull()
  expect(pictureOnShow(makeMove(opened, { type: 'bet', amount: 5 }, 0), bank)).toBe('picture.jpg')
})

test('a device whose clock is ahead sees the buzzers open and the countdown end by its own clock', () => {
  const opened = makeMove({ ...newGame, isHostPlaying: true }, { type: 'open', category: 0, row: 0 }, 1000)
  const view = viewOf(opened, bank, 'board', () => ({ url: '', description: '', credit: null }))
  expect(onDeviceClock(view, 500).state.open).toMatchObject({ buzzersOpenAt: 4500, endsAt: 14_500 })
})
