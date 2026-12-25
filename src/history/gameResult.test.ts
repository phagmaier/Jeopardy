import { expect, test } from 'vitest'
import { bankGame } from '../bank/bank.ts'
import type { CluePosition, Step } from '../game/game.ts'
import { stateOf, takeStep, undoStep } from '../game/game.ts'
import { resultId, resultOf } from './gameResult.ts'
import { MAYA, ROB, SAMPLE_GAME, newGame, playToTheEnd } from './sampleGame.ts'

const bank = bankGame(SAMPLE_GAME)!
const FINISHED_AT = 1_800_000_000_000
const topicAt = (category: number) => bank.boards[0][category]!.topic

const marks = ({ category, row }: CluePosition): Step[] => {
  if (category === 0) return [{ type: 'right', player: MAYA }]
  if (category === 1 && row < 2) return [{ type: 'wrong', player: MAYA }, { type: 'right', player: ROB }]
  return [{ type: 'nobody' }]
}
const finished = playToTheEnd(newGame(), {
  marks,
  dailyDouble: { amount: 500, isRight: true },
  final: { [MAYA]: { amount: 400, isRight: false }, [ROB]: { amount: 1100, isRight: true } },
})

test('a finished game keeps each name’s score and its answers by topic, with bets and the final', () => {
  expect(resultOf(finished, bank, FINISHED_AT)).toEqual({
    id: resultId(finished),
    finishedAt: FINISHED_AT,
    gameNumber: SAMPLE_GAME,
    rules: 'classic',
    length: 'short',
    players: [
      {
        name: 'Maya',
        score: 2000,
        topics: [
          { topic: topicAt(0), right: 5, missed: 0 },
          { topic: topicAt(1), right: 0, missed: 2 },
          { topic: bank.final.topic, right: 0, missed: 1 },
        ],
      },
      {
        name: 'Rob',
        score: 2200,
        topics: [
          { topic: topicAt(1), right: 2, missed: 0 },
          { topic: topicAt(5), right: 1, missed: 0 },
          { topic: bank.final.topic, right: 1, missed: 0 },
        ],
      },
    ],
  })
})

test('a game that isn’t finished has no result', () => {
  expect(resultOf(newGame(), bank, FINISHED_AT)).toBeNull()
  expect(resultOf(undoStep(finished), bank, FINISHED_AT)).toBeNull()
})

test('a score correction changes the score but isn’t an answer', () => {
  const skipped = playToTheEnd(newGame(), { marks: () => [{ type: 'nobody' }], dailyDouble: { amount: 5, isRight: false }, final: {} })
  expect(stateOf(skipped).final).toMatchObject({ phase: 'result', skipped: true })
  const corrected = takeStep(skipped, { type: 'correct', player: ROB, score: -300 })
  const before = resultOf(skipped, bank, FINISHED_AT)!
  const after = resultOf(corrected, bank, FINISHED_AT)!
  expect(after.players.map(({ score }) => score)).toEqual([-5, -300])
  expect(after.players.map(({ topics }) => topics)).toEqual(before.players.map(({ topics }) => topics))
})

test('a game saved without an identifier keeps the same one until it ends, unlike a different game', () => {
  const older = newGame()
  expect(resultId(finished)).toBe(resultId(older))
  expect(resultId({ ...older, dailyDoubles: [[], older.dailyDoubles[1]] })).toBe(resultId(older))
  expect(resultId({ ...older, gameNumber: SAMPLE_GAME + 1 })).not.toBe(resultId(older))
  expect(resultId({ ...older, id: 'new' })).toBe('new')
})
