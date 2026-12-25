import { expect, test } from 'vitest'
import { DEFAULT_OPTIONS, type Game, type Step, stateOf, undoStep } from './game.ts'
import { moodOf } from './moods.ts'

const MAYA = 0
const ROB = 1
const game: Game = {
  ...DEFAULT_OPTIONS,
  version: 1,
  gameNumber: 1,
  players: ['Maya', 'Rob', 'Lee'],
  starter: MAYA,
  length: 'short',
  dailyDoubles: [[{ category: 0, row: 1 }], [{ category: 1, row: 1 }, { category: 2, row: 4 }]],
  steps: [],
}
const after = (...steps: Step[]): Game => ({ ...game, steps })
const moodsIn = (played: Game) => played.players.map((_, player) => moodOf(stateOf(played), player))

const open: Step = { type: 'open', category: 0, row: 0 }
const openDailyDouble: Step = { type: 'open', category: 0, row: 1 }
const wrong = (player: number): Step => ({ type: 'wrong', player })
const right = (player: number): Step => ({ type: 'right', player })

test('a miss and a right answer show until the clue closes, and undo takes the last one back', () => {
  const stolen = after(open, wrong(MAYA), right(ROB))
  expect(moodsIn(after(open))).toEqual(['calm', 'calm', 'calm'])
  expect(moodsIn(stolen)).toEqual(['disappointed', 'happy', 'calm'])
  expect(moodsIn(undoStep(stolen))).toEqual(['disappointed', 'calm', 'calm'])
  expect(moodsIn(after(...stolen.steps, { type: 'close' }))).toEqual(['calm', 'calm', 'calm'])
})

test('the name with a Daily Double is nervous from before the bet until its answer is marked', () => {
  const bet: Step = { type: 'bet', amount: 100 }
  expect(moodsIn(after(openDailyDouble))).toEqual(['nervous', 'calm', 'calm'])
  expect(moodsIn(after(openDailyDouble, bet))).toEqual(['nervous', 'calm', 'calm'])
  expect(moodsIn(after(openDailyDouble, bet, wrong(MAYA)))).toEqual(['disappointed', 'calm', 'calm'])
})

test('everyone in the final is nervous until marked, and then the winner is happy', () => {
  const board = Array.from({ length: 30 }, (_, index): Step[] => {
    const position = { category: Math.floor(index / 5), row: index % 5 }
    const isDailyDouble = position.category === 0 && position.row === 1
    return [
      { type: 'open', ...position },
      ...(isDailyDouble ? [{ type: 'bet', amount: 5 } as const, right(MAYA)] : [{ type: 'nobody' } as const]),
      { type: 'close' },
    ]
  }).flat()
  const betting = after(...board, { type: 'correct', player: ROB, score: 300 })
  expect(moodsIn(betting)).toEqual(['nervous', 'nervous', 'calm'])
  const marking = after(
    ...betting.steps, { type: 'final', startedAt: 1, isHostPlaying: false }, { type: 'show' }, { type: 'bet', amount: 5 }, wrong(MAYA),
  )
  expect(moodsIn(marking)).toEqual(['disappointed', 'nervous', 'calm'])
  const finished = after(...marking.steps, { type: 'bet', amount: 0 }, wrong(ROB))
  expect(moodsIn(finished)).toEqual(['calm', 'happy', 'calm'])
})
