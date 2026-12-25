import { expect, test } from 'vitest'
import { type ScoreHistory, followScores } from './scoreChanges.ts'

const MAYA = 0
const ROB = 1
const miss = { player: MAYA, isRight: false, amount: 600 }
const steal = { player: ROB, isRight: true, amount: 600 }
const watchingFrom = (step: number): ScoreHistory => ({ step, changes: [] })
const afterSteal = [[2, miss], [3, steal]] as const
const watch = (updates: readonly (readonly [number, typeof miss | null])[]) =>
  updates.reduce((history, [step, mark]) => followScores(history, step, mark), watchingFrom(1))

test('a miss is still showing when a quick steal follows it', () => {
  expect(watch(afterSteal).changes).toEqual([{ ...miss, step: 2 }, { ...steal, step: 3 }])
})

test('undoing a steal removes it without showing the earlier miss again', () => {
  expect(watch([...afterSteal, [2, miss]]).changes).toEqual([{ ...miss, step: 2 }])
  const settled = { step: 3, changes: [] }
  expect(followScores(settled, 2, miss).changes).toEqual([])
})

test('a name marked again shows only its latest change', () => {
  const next = { ...miss, isRight: true, amount: 400 }
  expect(watch([[2, miss], [3, next]]).changes).toEqual([{ ...next, step: 3 }])
})

test('a screen that missed some steps doesn’t celebrate an old mark', () => {
  expect(watch([[9, steal]]).changes).toEqual([])
})
