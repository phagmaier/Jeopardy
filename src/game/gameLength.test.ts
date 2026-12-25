import { expect, test } from 'vitest'
import { parseGame } from '../windows/savedGame.ts'
import { DEFAULT_OPTIONS, type Game, type GameOptions, type Move, makeMove, setHostPlaying, stateOf, undoStep } from './game.ts'

const MAYA = 0
const ROB = 1
const NOW = 1_000_000

const newGame = (options: Partial<GameOptions>): Game => ({
  ...DEFAULT_OPTIONS,
  ...options,
  version: 1,
  gameNumber: 1,
  players: ['Maya', 'Rob'],
  starter: MAYA,
  dailyDoubles: [[{ category: 4, row: 1 }], [{ category: 1, row: 2 }, { category: 4, row: 4 }]],
  steps: [],
})

const play = (game: Game, ...moves: Move[]) =>
  moves.reduce((before, move) => {
    const after = makeMove(before, move, NOW, 0)
    expect(after, `${JSON.stringify(move)} should be allowed`).not.toBe(before)
    return after
  }, game)

function firstBoardPlayed(options: Partial<GameOptions>) {
  let game = newGame(options)
  for (let category = 0; category < 6; category++) {
    for (let row = 0; row < 5; row++) {
      const isDouble = category === 4 && row === 1
      const answered: Move[] = [...(isDouble ? [{ type: 'bet', amount: 500 } as const] : []), { type: 'right', player: MAYA }]
      game = play(game, { type: 'open', category, row }, ...answered, { type: 'close' })
    }
  }
  return game
}

const LAST_CLUE = { category: 5, row: 4, winner: MAYA }

test.each(['classic', 'family'] as const)('closing the last clue of a one-board game with %s rules begins the final', rules => {
  const game = firstBoardPlayed({ rules, length: 'short' })
  expect(stateOf(game)).toMatchObject({
    board: 0, open: null, scores: [18_100, 0], final: { phase: 'category', order: rules === 'family' ? [ROB, MAYA] : [MAYA] },
  })
  expect(stateOf(game).played).toHaveLength(30)
  expect(makeMove(game, { type: 'open', category: 0, row: 0 }, NOW)).toBe(game)

  const undone = undoStep(game)
  expect(stateOf(undone)).toMatchObject({ scores: [18_100, 0], open: LAST_CLUE, final: null })
  expect(stateOf(play(undone, { type: 'close' }))).toEqual(stateOf(game))
})

test('closing the last clue of the first board in a full game still begins the second board', () => {
  const game = firstBoardPlayed({ length: 'full' })
  expect(stateOf(game)).toMatchObject({ board: 1, played: [], scores: [18_100, 0], picker: MAYA, final: null })
  expect(stateOf(undoStep(game))).toMatchObject({ board: 0, scores: [18_100, 0], open: LAST_CLUE })
})

test('a one-board game is skipped to its result when nobody can play the Classic final', () => {
  const beforeClose = undoStep(firstBoardPlayed({ length: 'short' }))
  const empty = undoStep(beforeClose)
  const missed = play(empty, { type: 'wrong', player: ROB }, { type: 'nobody' }, { type: 'close' })
  const corrected = play(missed, { type: 'correct', player: MAYA, score: 0 })
  expect(stateOf(corrected).final).toEqual({ phase: 'result', skipped: true, winners: [MAYA] })
})

test('a one-board game resumes in the same place and plays through to a winner', () => {
  const resumed = parseGame(JSON.stringify(firstBoardPlayed({ length: 'short' })))!.game
  expect(resumed.length).toBe('short')
  const finished = play(setHostPlaying(resumed, true), { type: 'final' }, { type: 'show' }, { type: 'bet', amount: 100 }, { type: 'wrong', player: MAYA })
  expect(stateOf(finished)).toMatchObject({ scores: [18_000, 0], final: { phase: 'result', winners: [MAYA] } })
})
