import { describe, expect, test } from 'vitest'
import { type Game, type Step, isBoardFinished, setHostPlaying, stateOf, takeStep, undoStep } from './game.ts'

const MAYA = 0
const ROB = 1
const COUCH = 2

const newGame = (): Game => ({
  version: 1,
  players: ['Maya', 'Rob', 'The Couch'],
  starter: MAYA,
  isHostPlaying: false,
  steps: [],
})

const play = (steps: Step[], from = newGame()) =>
  steps.reduce((game, step) => {
    const next = takeStep(game, step)
    expect(next, `${JSON.stringify(step)} should be allowed`).not.toBe(game)
    return next
  }, from)

const open = (category: number, row: number): Step => ({ type: 'open', category, row })
const openAsPlayer = (category: number, row: number): Step => ({ type: 'open', category, row, isHostPlaying: true })
const lock = (player: number): Step => ({ type: 'lock', player })
const show: Step = { type: 'show' }
const right = (player: number): Step => ({ type: 'right', player })
const wrong = (player: number): Step => ({ type: 'wrong', player })
const nobody: Step = { type: 'nobody' }
const close: Step = { type: 'close' }
const correct = (player: number, score: number): Step => ({ type: 'correct', player, score })

describe('scoring', () => {
  test.each([
    [0, 200],
    [1, 400],
    [2, 600],
    [3, 800],
    [4, 1000],
  ])('row %i is worth $%i', (row, value) => {
    expect(stateOf(play([open(0, row), right(ROB)])).scores).toEqual([0, value, 0])
  })

  test('a wrong answer can take a score below zero without showing the answer', () => {
    const state = stateOf(play([open(3, 4), wrong(COUCH)]))
    expect(state.scores).toEqual([0, 0, -1000])
    expect(state.open?.answerShown).toBe(false)
  })

  test('another name can steal after a miss', () => {
    const state = stateOf(play([open(1, 2), wrong(MAYA), right(COUCH)]))
    expect(state.scores).toEqual([-600, 0, 600])
    expect(state.open?.answerShown).toBe(true)
  })

  test('the answer is shown once every name has missed', () => {
    const state = stateOf(play([open(0, 0), wrong(MAYA), wrong(ROB), wrong(COUCH)]))
    expect(state.scores).toEqual([-200, -200, -200])
    expect(state.open?.answerShown).toBe(true)
  })

  test('the host can show the answer when nobody has it', () => {
    const state = stateOf(play([open(0, 0), nobody]))
    expect(state.scores).toEqual([0, 0, 0])
    expect(state.open?.answerShown).toBe(true)
  })

  test('a corrected score is the base for later clues', () => {
    expect(stateOf(play([correct(ROB, -150), open(0, 0), right(ROB)])).scores).toEqual([0, 50, 0])
  })
})

describe('when the host is playing', () => {
  test('locked-in names are marked in order until one is right', () => {
    const locked = play([openAsPlayer(0, 2), lock(COUCH), lock(MAYA), lock(ROB)])
    expect(stateOf(locked).scores).toEqual([0, 0, 0])
    expect(stateOf(locked).open?.answerShown).toBe(false)

    const marked = play([show, wrong(COUCH), right(MAYA)], locked)
    expect(stateOf(marked).scores).toEqual([600, 0, -600])
    expect(takeStep(marked, right(ROB))).toBe(marked)
    expect(takeStep(marked, wrong(ROB))).toBe(marked)
    expect(stateOf(play([close], marked)).picker).toBe(MAYA)
  })

  test('no scores change when nobody locks in', () => {
    const state = stateOf(play([openAsPlayer(0, 2), show, close]))
    expect(state.scores).toEqual([0, 0, 0])
    expect(state.picker).toBe(MAYA)
    expect(state.played).toEqual([{ category: 0, row: 2 }])
  })

  test('every locked-in name can be wrong', () => {
    const steps = [openAsPlayer(0, 2), lock(ROB), lock(COUCH), show, wrong(ROB), wrong(COUCH), close]
    const state = stateOf(play(steps))
    expect(state.scores).toEqual([0, -600, -600])
    expect(state.picker).toBe(MAYA)
  })

  test('the option cannot change while a clue is open', () => {
    const between = setHostPlaying(newGame(), true)
    expect(between.isHostPlaying).toBe(true)
    const during = play([openAsPlayer(0, 0)], between)
    expect(setHostPlaying(during, false)).toBe(during)
  })

  test('undoing back into a clue keeps the option it was opened with', () => {
    const closed = play([openAsPlayer(0, 0), lock(ROB), show, right(ROB), close])
    const reopened = undoStep(setHostPlaying(closed, false))
    expect(stateOf(reopened).open?.isHostPlaying).toBe(true)
    expect(stateOf(undoStep(undoStep(reopened))).open).toMatchObject({ locked: [ROB], answerShown: false })
  })
})

describe('who picks next', () => {
  test('the starter picks first', () => {
    expect(stateOf({ ...newGame(), starter: COUCH }).picker).toBe(COUCH)
  })

  test('the name with the right answer picks next', () => {
    expect(stateOf(play([open(0, 0), wrong(MAYA), right(ROB), close])).picker).toBe(ROB)
  })

  test('the same name picks again when nobody is right', () => {
    const robPicks = play([open(0, 0), right(ROB), close])
    expect(stateOf(play([open(0, 1), wrong(MAYA), nobody, close], robPicks)).picker).toBe(ROB)
  })
})

describe('steps that are refused', () => {
  test.each<[string, Step[], Step]>([
    ['a second answer from one name', [open(0, 0), wrong(MAYA)], right(MAYA)],
    ['an answer after the right one', [open(0, 0), right(MAYA)], right(ROB)],
    ['an answer after it was shown', [open(0, 0), nobody], wrong(ROB)],
    ['leaving before the answer is shown', [open(0, 0)], close],
    ['opening over an open clue', [open(0, 0)], open(0, 1)],
    ['opening a played clue', [open(0, 0), nobody, close], open(0, 0)],
    ['opening a clue that does not exist', [], open(6, 0)],
    ['correcting a score during a clue', [open(0, 0)], correct(MAYA, 400)],
    ['marking a name that does not exist', [open(0, 0)], right(3)],
    ['locking in when the host is not playing', [open(0, 0)], lock(MAYA)],
    ['marking before the answer is shown to a playing host', [openAsPlayer(0, 0), lock(MAYA)], right(MAYA)],
    ['locking in twice', [openAsPlayer(0, 0), lock(MAYA)], lock(MAYA)],
    ['locking in after the answer is shown', [openAsPlayer(0, 0), show], lock(MAYA)],
    ['marking out of order', [openAsPlayer(0, 0), lock(ROB), lock(MAYA), show], right(MAYA)],
    ['marking a name that is not locked in', [openAsPlayer(0, 0), lock(ROB), show], wrong(MAYA)],
    ['leaving with a locked-in name unmarked', [openAsPlayer(0, 0), lock(ROB), show], close],
  ])('%s', (_, before, refused) => {
    const game = play(before)
    expect(takeStep(game, refused)).toBe(game)
  })
})

test('the board is finished after its 30th clue is closed', () => {
  let game = newGame()
  for (let category = 0; category < 6; category++) {
    for (let row = 0; row < 5; row++) {
      expect(isBoardFinished(stateOf(game))).toBe(false)
      game = play([open(category, row), right(ROB), close], game)
    }
  }
  expect(isBoardFinished(stateOf(game))).toBe(true)
  expect(stateOf(game).scores).toEqual([0, 18000, 0])
})

test('undo goes back through every kind of step to the start', () => {
  const steps = [
    open(0, 0), wrong(MAYA), right(ROB), close,
    correct(COUCH, 1200),
    open(5, 4), wrong(COUCH), wrong(ROB), wrong(MAYA), close,
    open(2, 2), nobody, close,
    openAsPlayer(3, 3), lock(ROB), lock(MAYA), show, wrong(ROB), right(MAYA), close,
  ]
  const before: ReturnType<typeof stateOf>[] = []
  let game = newGame()
  for (const step of steps) {
    before.push(stateOf(game))
    game = play([step], game)
  }
  while (before.length > 0) {
    game = undoStep(game)
    expect(stateOf(game)).toEqual(before.pop())
  }
  expect(stateOf(game)).toEqual({ scores: [0, 0, 0], picker: MAYA, played: [], open: null })
  expect(undoStep(game)).toEqual(newGame())
})
