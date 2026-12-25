import { describe, expect, test } from 'vitest'
import { type Award, awardsOf } from './awards.ts'
import { DEFAULT_OPTIONS, type Game, type Step, makeMove, takeStep, undoStep } from './game.ts'

const MAYA = 0
const ROB = 1
const COUCH = 2
const DOUBLES: Game['dailyDoubles'] = [[{ category: 4, row: 1 }], [{ category: 1, row: 2 }, { category: 4, row: 4 }]]

const titlesFor = (board: string) => Array.from({ length: 6 }, (_, category) => `${board} ${category}`)
const TITLES = [titlesFor('First'), titlesFor('Second')]

const newGame = (players = ['Maya', 'Rob', 'The Couch']): Game => ({
  ...DEFAULT_OPTIONS, version: 1, gameNumber: 1, players, starter: MAYA, dailyDoubles: DOUBLES, steps: [],
})

const play = (steps: Step[], from = newGame()) =>
  steps.reduce((game, step) => {
    const next = takeStep(game, step)
    expect(next, `${JSON.stringify(step)} should be allowed`).not.toBe(game)
    return next
  }, from)

const open = (category: number, row: number): Step => ({ type: 'open', category, row })
const right = (player: number): Step => ({ type: 'right', player })
const wrong = (player: number): Step => ({ type: 'wrong', player })
const bet = (amount: number): Step => ({ type: 'bet', amount })
const correct = (player: number, score: number): Step => ({ type: 'correct', player, score })
const nobody: Step = { type: 'nobody' }
const close: Step = { type: 'close' }
const wonBy = (player: number, category: number, row: number): Step[] => [open(category, row), right(player), close]

const awardIn = (game: Game, kind: Award['kind']) => awardsOf(game, TITLES).find(award => award.kind === kind)
const awardAfter = (steps: Step[], kind: Award['kind']) => awardIn(play(steps), kind)

const knownGame = () => play([
  open(0, 0), wrong(MAYA), right(ROB), close,
  ...wonBy(ROB, 0, 1),
  open(0, 4), wrong(MAYA), wrong(ROB), right(COUCH), close,
  open(1, 0), nobody, close,
  ...wonBy(MAYA, 2, 4),
  open(4, 1), bet(900), right(MAYA), close,
  ...wonBy(MAYA, 2, 3),
])
const KNOWN_AWARDS: Award[] = [
  { kind: 'most-correct', players: [MAYA], amount: 3, category: null },
  { kind: 'longest-streak', players: [MAYA], amount: 3, category: null },
  { kind: 'biggest-comeback', players: [MAYA], amount: 2700, category: null },
  { kind: 'biggest-bet', players: [MAYA], amount: 900, category: null },
  { kind: 'best-category', players: [MAYA, ROB], amount: 2, category: null },
]

test('a known game gives the expected awards, also after undoing and resuming it', () => {
  const game = knownGame()
  expect(awardsOf(game, TITLES)).toEqual(KNOWN_AWARDS)
  const resumed: Game = JSON.parse(JSON.stringify(game))
  expect(awardsOf(resumed, TITLES)).toEqual(KNOWN_AWARDS)

  const undone = undoStep(undoStep(game))
  expect(awardIn(undone, 'most-correct')).toMatchObject({ players: [MAYA, ROB], amount: 2 })
  expect(awardIn(undone, 'best-category')).toMatchObject({ players: [ROB], category: 'First 0' })
  expect(awardsOf(play([right(MAYA), close], undone), TITLES)).toEqual(KNOWN_AWARDS)
})

test('a game nobody answered has no awards', () => {
  expect(awardsOf(play([open(0, 0), nobody, close, open(0, 1), wrong(ROB), nobody, close, correct(MAYA, 5000)]), TITLES)).toEqual([])
})

describe('the longest streak', () => {
  test('lasts through other people’s clues and unanswered ones, and ends with the name’s own miss', () => {
    const steps = [...wonBy(ROB, 0, 0), ...wonBy(MAYA, 0, 1), open(0, 2), nobody, close, ...wonBy(ROB, 0, 3)]
    expect(awardAfter(steps, 'longest-streak')).toMatchObject({ players: [ROB], amount: 2 })
    const missed: Step[] = [...wonBy(ROB, 0, 0), open(0, 1), wrong(ROB), right(MAYA), close, ...wonBy(ROB, 0, 2)]
    expect(awardAfter(missed, 'longest-streak')).toBeUndefined()
  })
})

describe('the biggest comeback', () => {
  test('goes to a name that was below zero, even if somebody was lower', () => {
    const steps = [open(0, 0), wrong(MAYA), nobody, close, open(0, 3), wrong(ROB), nobody, close, ...wonBy(MAYA, 1, 4)]
    expect(awardAfter(steps, 'biggest-comeback')).toMatchObject({ players: [MAYA], amount: 1000 })
  })

  test('counts from $0 only once somebody else is ahead', () => {
    expect(awardAfter(wonBy(ROB, 0, 4), 'biggest-comeback')).toBeUndefined()
    expect(awardAfter([...wonBy(ROB, 0, 0), ...wonBy(MAYA, 0, 4)], 'biggest-comeback')).toMatchObject({ players: [MAYA], amount: 1000 })
  })

  test('leaves out what a score correction added', () => {
    const steps = [open(0, 4), wrong(MAYA), nobody, close, correct(MAYA, 4000), ...wonBy(MAYA, 0, 0)]
    expect(awardAfter(steps, 'biggest-comeback')).toMatchObject({ players: [MAYA], amount: 200 })
    expect(awardAfter(steps.slice(0, -3), 'biggest-comeback')).toBeUndefined()
  })
})

function bothBoards(picker = MAYA, onCheapestOfFirstCategory: Step = nobody): Step[] {
  return DOUBLES.flatMap(doubles =>
    Array.from({ length: 30 }, (_, index) => ({ category: Math.floor(index / 5), row: index % 5 })).flatMap(({ category, row }): Step[] =>
      doubles.some(double => double.category === category && double.row === row)
        ? [open(category, row), bet(100), wrong(picker), close]
        : [open(category, row), category === 0 && row === 0 ? onCheapestOfFirstCategory : nobody, close]),
  )
}

describe('the biggest bet won', () => {
  const beforeFinal = () => play([
    ...bothBoards(), correct(ROB, 3000), correct(COUCH, 2000),
    { type: 'final', startedAt: 0, isHostPlaying: false }, { type: 'show' },
  ])

  test('can be won in the final, and a bet that was lost doesn’t count', () => {
    const game = play([bet(1500), right(COUCH), bet(3000), wrong(ROB)], beforeFinal())
    expect(awardIn(game, 'biggest-bet')).toMatchObject({ players: [COUCH], amount: 1500 })
  })

  test('needs more than $0', () => {
    const game = play([bet(0), right(COUCH), bet(0), right(ROB)], beforeFinal())
    expect(awardIn(game, 'biggest-bet')).toBeUndefined()
    expect(awardIn(game, 'most-correct')).toMatchObject({ players: [ROB, COUCH], amount: 1 })
  })
})

describe('the best category', () => {
  test('names the category when everyone who shares the award did it there', () => {
    const steps = [0, 1, 2, 3].flatMap(row => wonBy(row % 2 === 0 ? ROB : COUCH, 3, row))
    expect(awardAfter(steps, 'best-category')).toEqual({ kind: 'best-category', players: [ROB, COUCH], amount: 2, category: 'First 3' })
  })

  test('keeps the same column on the two boards apart', () => {
    const game = play(bothBoards(ROB, right(ROB)), { ...newGame(), starter: ROB })
    expect(awardIn(game, 'most-correct')).toMatchObject({ players: [ROB], amount: 2 })
    expect(awardIn(game, 'best-category')).toBeUndefined()
  })

  test('needs two right answers', () => {
    expect(awardAfter([...wonBy(ROB, 0, 0), ...wonBy(ROB, 1, 0)], 'best-category')).toBeUndefined()
  })
})

describe('the fastest buzz', () => {
  const OPENED_AT = 1_000_000
  const openForBuzzes = (row: number, isHostPlaying = false): Step => ({ type: 'open', category: 0, row, isHostPlaying, openedAt: OPENED_AT })
  const buzz = (player: number, after: number): Step => ({ type: 'buzz', player, buzzedAt: OPENED_AT + after })
  const missAt = (player: number, after: number): Step => ({ type: 'wrong', player, markedAt: OPENED_AT + after })
  const fastestAfter = (steps: Step[]) => awardAfter(steps, 'fastest-buzz')

  test('counts only buzzes that were answered right', () => {
    const steps = [
      openForBuzzes(0), buzz(ROB, 900), right(ROB), close,
      openForBuzzes(1), buzz(MAYA, 300), wrong(MAYA), nobody, close,
      openForBuzzes(2), buzz(COUCH, 1400), right(COUCH), close,
    ]
    expect(fastestAfter(steps)).toEqual({ kind: 'fastest-buzz', players: [ROB], amount: 900, category: null })
    expect(fastestAfter(steps.slice(4, 9))).toBeUndefined()
  })

  test('forgets a buzz that was undone', () => {
    const undone = undoStep(undoStep(play([openForBuzzes(0), buzz(MAYA, 200), right(MAYA)])))
    expect(awardIn(play([buzz(ROB, 2500), right(ROB)], undone), 'fastest-buzz')).toMatchObject({ players: [ROB], amount: 2500 })
  })

  test('times a steal from the miss that reopened the buzzers', () => {
    const steal = [openForBuzzes(0), buzz(ROB, 900), missAt(ROB, 6000), buzz(COUCH, 6700), right(COUCH)]
    expect(fastestAfter(steal)).toMatchObject({ players: [COUCH], amount: 700 })
    const onPaper = [openForBuzzes(0), missAt(MAYA, 1000), buzz(ROB, 1500), right(ROB)]
    expect(fastestAfter(onPaper)).toMatchObject({ players: [ROB], amount: 1500 })
  })

  test('times a steal from a miss the host marks during play', () => {
    const buzzed = play([openForBuzzes(0), buzz(ROB, 900)])
    const reopened = makeMove(buzzed, { type: 'wrong', player: ROB }, OPENED_AT + 6000)
    expect(awardIn(play([buzz(COUCH, 6700), right(COUCH)], reopened), 'fastest-buzz')).toMatchObject({ players: [COUCH], amount: 700 })
  })

  test('starts after the delay when the host is playing, and ignores names locked in by hand', () => {
    const steps: Step[] = [openForBuzzes(0, true), { type: 'lock', player: MAYA }, buzz(ROB, 3400), { type: 'show' }, wrong(MAYA), right(ROB)]
    expect(fastestAfter(steps)).toMatchObject({ players: [ROB], amount: 400 })
    expect(fastestAfter([...steps.slice(0, 4), right(MAYA)])).toBeUndefined()
  })

  test('is left out when the times are missing, as in a local game or one saved before they were kept', () => {
    expect(fastestAfter([openForBuzzes(0), { type: 'buzz', player: ROB }, right(ROB)])).toBeUndefined()
    expect(fastestAfter([open(0, 0), { type: 'open-buzzers' }, buzz(ROB, 500), right(ROB)])).toBeUndefined()
    expect(fastestAfter([openForBuzzes(0), buzz(ROB, 900), wrong(ROB), buzz(COUCH, 6700), right(COUCH)])).toBeUndefined()
    expect(fastestAfter(wonBy(ROB, 0, 0))).toBeUndefined()
  })
})
