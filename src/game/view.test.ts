import { expect, test } from 'vitest'
import type { BankGame, Category } from '../bank/format.ts'
import { DEFAULT_OPTIONS, type Game, type Step, makeMove } from './game.ts'
import { onDeviceClock, pictureOnShow, viewOf } from './view.ts'

const picture = { file: 'picture.jpg', description: '', author: '', license: '', source: '' }
const categories: Category[] = Array.from({ length: 6 }, (_, category) => ({
  topic: 'NBA',
  title: `Category ${category}`,
  clues: Array.from({ length: 5 }, () => ({ text: '', answer: '', accept: [], source: '', checked: '', picture })),
}))
const bank: BankGame = { number: 1, boards: [categories, categories], final: { topic: 'NBA', title: '', clue: categories[0]!.clues[0]! } }
const newGame: Game = {
  ...DEFAULT_OPTIONS,
  version: 1,
  gameNumber: 1,
  players: ['Maya', 'Rob'],
  starter: 0,
  dailyDoubles: [[{ category: 0, row: 1 }], [{ category: 1, row: 1 }, { category: 2, row: 4 }]],
  steps: [],
}

function bothBoards(): Step[] {
  return newGame.dailyDoubles.flatMap(doubles =>
    categories.flatMap(({ clues }, category) => clues.flatMap((_, row): Step[] => {
      const isDouble = doubles.some(double => double.category === category && double.row === row)
      const answered: Step[] = isDouble ? [{ type: 'bet', amount: 5 }, { type: 'right', player: 0 }] : [{ type: 'right', player: 0 }]
      return [{ type: 'open', category, row }, ...answered, { type: 'close' }]
    })),
  )
}

test('a Daily Double’s picture stays hidden until the bet is placed', () => {
  const opened = makeMove(newGame, { type: 'open', category: 0, row: 1 }, 0)
  expect(pictureOnShow(opened, bank)).toBeNull()
  expect(pictureOnShow(makeMove(opened, { type: 'bet', amount: 5 }, 0), bank)).toBe('picture.jpg')
})

test('the awards are only sent once the game has a result', () => {
  const atResult = [{ type: 'final', startedAt: 0, isHostPlaying: false }, { type: 'show' }, { type: 'bet', amount: 5 }, { type: 'right', player: 0 }] satisfies Step[]
  const awardsAfter = (steps: Step[]) => viewOf({ ...newGame, steps }, bank, 'host', 0, noPicture).awards
  expect(awardsAfter([...bothBoards(), ...atResult.slice(0, -1)])).toEqual([])
  expect(awardsAfter([...bothBoards(), ...atResult])).toContainEqual({ kind: 'most-correct', players: [0], amount: 61, category: null })
})

const noPicture = () => ({ url: '', description: '', credit: null })

test.each([
  ['a clue with a locked answer', [{ type: 'open', category: 0, row: 0, isHostPlaying: true }, { type: 'lock', player: 0 }]],
  ['the final clue', [...bothBoards(), { type: 'final', startedAt: 0, isHostPlaying: true }]],
] satisfies [string, Step[]][])('a playing host gets the answer to %s with everyone else, once the countdown ends', (_, steps) => {
  const shown = makeMove({ ...newGame, isHostPlaying: true, steps }, { type: 'show' }, 1000)
  for (const audience of ['host', 'board'] as const) {
    const during = viewOf(shown, bank, audience, 3999, noPicture)
    expect(during).toMatchObject({ isAnswerComing: true, clue: { content: { answer: null } } })
    const after = viewOf(shown, bank, audience, 4000, noPicture)
    expect(after).toMatchObject({ isAnswerComing: false, clue: { content: { answer: { text: '' } } } })
  }
  expect(onDeviceClock(viewOf(shown, bank, 'board', 1000, noPicture), 500).state.answerAt).toBe(4500)
})

test.each([false, true])('with host playing: %s, the board gets the answer immediately when nobody answered', isHostPlaying => {
  const opened = makeMove({ ...newGame, isHostPlaying }, { type: 'open', category: 0, row: 0 }, 0)
  const shown = makeMove(opened, { type: isHostPlaying ? 'show' : 'nobody' }, 1000)
  for (const audience of ['host', 'board'] as const) {
    const before = viewOf(opened, bank, audience, 1000, noPicture)
    expect(before.clue?.content?.answer).toEqual(audience === 'host' && !isHostPlaying ? expect.objectContaining({ text: '' }) : null)
    expect(viewOf(shown, bank, audience, 1000, noPicture)).toMatchObject({ isAnswerComing: false, clue: { content: { answer: { text: '' } } } })
  }
})

test('a device whose clock is ahead sees the buzzers open and the countdown end by its own clock', () => {
  const opened = makeMove({ ...newGame, isHostPlaying: true }, { type: 'open', category: 0, row: 0 }, 1000)
  const view = viewOf(opened, bank, 'board', 1000, noPicture)
  expect(onDeviceClock(view, 500).state.open).toMatchObject({ buzzersOpenAt: 4500, endsAt: 14_500 })
})
