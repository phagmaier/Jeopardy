import { describe, expect, test } from 'vitest'
import { parseGame } from '../windows/savedGame.ts'
import { DEFAULT_OPTIONS, type Game, type GameOptions, type Move, makeMove, stateOf, undoStep } from './game.ts'

const MAYA = 0
const ROB = 1
const LEE = 2
const NOW = 1_000_000

const newGame = (options: Partial<GameOptions> = {}): Game => ({
  ...DEFAULT_OPTIONS,
  ...options,
  version: 1,
  gameNumber: 1,
  players: ['Maya', 'Rob', 'Lee'],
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

const open = (category: number, row: number): Move => ({ type: 'open', category, row })
const bet = (amount: number): Move => ({ type: 'bet', amount })
const right = (player: number): Move => ({ type: 'right', player })
const wrong = (player: number): Move => ({ type: 'wrong', player })
const correct = (player: number, score: number): Move => ({ type: 'correct', player, score })

const FAMILY = { rules: 'family' } as const

describe('a miss on a regular clue', () => {
  test.each([
    ['classic', [-600, 600, 0]],
    ['family', [0, 600, 0]],
  ] as const)('with %s rules leaves the clue open to steal', (rules, scores) => {
    const missed = play(newGame({ rules }), open(0, 2), wrong(MAYA))
    expect(stateOf(missed).open).toMatchObject({ missed: [MAYA], answerShown: false })
    expect(makeMove(missed, right(MAYA), NOW)).toBe(missed)
    expect(stateOf(play(missed, right(ROB))).scores).toEqual(scores)
  })

  test('with Family rules is still marked wrong, for $0', () => {
    expect(stateOf(play(newGame(FAMILY), open(0, 2), wrong(MAYA))).mark).toEqual({ player: MAYA, isRight: false, amount: 0 })
  })

  test('with Family rules and a playing host costs nothing either', () => {
    const locked = play(newGame({ ...FAMILY, isHostPlaying: true }), open(0, 2), { type: 'lock', player: LEE }, { type: 'lock', player: ROB })
    expect(stateOf(play(locked, { type: 'show' }, wrong(LEE), right(ROB))).scores).toEqual([0, 600, 0])
  })
})

test.each(['classic', 'family'] as const)('a Daily Double with %s rules can still be lost, and take a score further below zero', rules => {
  const picked = play(newGame({ rules }), correct(MAYA, -200), open(4, 1))
  for (const amount of [4, 1001]) expect(makeMove(picked, bet(amount), NOW)).toBe(picked)
  expect(stateOf(play(picked, bet(1000))).open?.dailyDouble).toMatchObject({ bet: 1000 })
  const lost = play(picked, bet(300), wrong(MAYA))
  expect(stateOf(lost)).toMatchObject({ scores: [-500, 0, 0], mark: { isRight: false, amount: 300 } })
})

describe('the time for a clue', () => {
  test.each([
    ['classic', 10],
    ['family', 15],
  ] as const)('with %s rules is %i seconds, a Daily Double included', (rules, seconds) => {
    const inTime = { seconds, endsAt: NOW + seconds * 1000 }
    expect(stateOf(play(newGame({ rules }), open(0, 0))).open).toMatchObject(inTime)
    expect(stateOf(play(newGame({ rules }), open(4, 1), bet(5))).open).toMatchObject(inTime)
    const withHost = play(newGame({ rules, isHostPlaying: true }), open(0, 0))
    expect(stateOf(withHost).open).toMatchObject({ seconds, buzzersOpenAt: NOW + 3000, endsAt: NOW + 3000 + seconds * 1000 })
  })

  test('with Family rules the host can return immediately when nobody got it', () => {
    const shown = makeMove(play(newGame(FAMILY), open(0, 0)), { type: 'nobody' }, NOW)
    expect(stateOf(makeMove(shown, { type: 'close' }, NOW))).toMatchObject({ open: null, scores: [0, 0, 0] })
  })
})

test('a game keeps its rules after a refresh, and one saved before there was a choice is Classic', () => {
  const family = play(newGame(FAMILY), open(0, 2), wrong(MAYA))
  expect(parseGame(JSON.stringify(family))?.game).toEqual(family)
  const older = JSON.stringify(play(newGame(), open(0, 2), wrong(MAYA)), (key, value) => (key === 'rules' ? undefined : value))
  expect(older).not.toContain('rules')
  expect(stateOf(parseGame(older)!.game)).toMatchObject({ scores: [-600, 0, 0], open: { seconds: 10 } })
})

test('undoing a miss that cost nothing gives the name its turn back', () => {
  const opened = play(newGame(FAMILY), open(0, 2))
  expect(stateOf(undoStep(play(opened, wrong(MAYA))))).toEqual(stateOf(opened))
})

describe('the final', () => {
  const finalAfter = (options: Partial<GameOptions>, scores: number[]) => {
    let game = newGame(options)
    for (const doubles of game.dailyDoubles) {
      for (let category = 0; category < 6; category++) {
        for (let row = 0; row < 5; row++) {
          const isDouble = doubles.some(double => double.category === category && double.row === row)
          const answered: Move[] = isDouble ? [bet(5), wrong(MAYA)] : [{ type: 'nobody' }]
          game = play(game, open(category, row), ...answered, { type: 'close' })
        }
      }
    }
    const now = stateOf(game).scores
    return play(game, ...[LEE, ROB, MAYA].filter(player => scores[player] !== now[player]).map(player => correct(player, scores[player]!)))
  }
  const toMarking = (game: Game) => play(game, { type: 'final' }, { type: 'show' })
  const allowsBets = (game: Game, most: number) => {
    for (const amount of [-1, 0.5, most + 1]) expect(makeMove(game, bet(amount), NOW)).toBe(game)
    play(game, bet(0))
    return play(game, bet(most))
  }
  const SCORES = [4000, 300, -400]

  test('with Classic rules takes only the names above $0, betting up to their score', () => {
    const category = finalAfter({}, SCORES)
    expect(stateOf(category).final).toEqual({ phase: 'category', order: [ROB, MAYA] })
    const rob = allowsBets(toMarking(category), 300)
    expect(stateOf(play(allowsBets(play(rob, wrong(ROB)), 4000), right(MAYA)))).toMatchObject({
      scores: [8000, 0, -400], final: { phase: 'result', winners: [MAYA] },
    })
  })

  test('with Family rules takes everyone from the lowest score up, betting up to their score or $1,000', () => {
    const category = finalAfter(FAMILY, SCORES)
    expect(stateOf(category).final).toEqual({ phase: 'category', order: [LEE, ROB, MAYA] })
    const lee = allowsBets(toMarking(category), 1000)
    expect(stateOf(play(lee, right(LEE))).scores[LEE]).toBe(600)
    const rob = allowsBets(play(lee, wrong(LEE)), 1000)
    expect(stateOf(rob).scores[LEE]).toBe(-1400)
    const maya = allowsBets(play(rob, wrong(ROB)), 4000)
    const finished = play(maya, wrong(MAYA))
    expect(stateOf(finished)).toMatchObject({ scores: [0, -700, -1400], final: { phase: 'result', winners: [MAYA] } })
    expect(stateOf(undoStep(finished))).toEqual(stateOf(maya))
  })

  test('is skipped when nobody is above $0 with Classic rules, and played with Family rules', () => {
    const scores = [0, -200, 0]
    expect(stateOf(finalAfter({}, scores)).final).toEqual({ phase: 'result', skipped: true, winners: [MAYA, LEE] })
    const category = finalAfter(FAMILY, scores)
    expect(stateOf(category).final).toEqual({ phase: 'category', order: [ROB, MAYA, LEE] })
    allowsBets(toMarking(category), 1000)
  })

  test('with Family rules keeps everyone in after a score correction, which moves the limit and the order', () => {
    const corrected = play(finalAfter(FAMILY, SCORES), correct(LEE, 2500))
    expect(stateOf(corrected).final).toEqual({ phase: 'category', order: [ROB, LEE, MAYA] })
    const lee = play(toMarking(corrected), bet(0), right(ROB))
    allowsBets(lee, 2500)
    expect(stateOf(undoStep(corrected)).final).toMatchObject({ order: [LEE, ROB, MAYA] })
  })

  test.each([{}, FAMILY])('with options %o can end in a shared win', options => {
    const tied = play(toMarking(finalAfter(options, [500, 1000, -5000])), ...('rules' in options ? [bet(0), wrong(LEE)] : []))
    expect(stateOf(play(tied, bet(500), right(MAYA), bet(0), right(ROB))).final).toMatchObject({ winners: [MAYA, ROB] })
  })
})
