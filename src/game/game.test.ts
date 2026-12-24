import { describe, expect, test } from 'vitest'
import {
  type Game,
  type Step,
  dailyDoubleBetLimits,
  isBoardFinished,
  setHostPlaying,
  startCountdown,
  stateOf,
  takeStep,
  undoStep,
  winnersOf,
} from './game.ts'

const MAYA = 0
const ROB = 1
const COUCH = 2

const newGame = (): Game => ({
  version: 1,
  players: ['Maya', 'Rob', 'The Couch'],
  starter: MAYA,
  isHostPlaying: false,
  gameNumber: 1,
  dailyDoubles: [],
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

const bet = (amount: number): Step => ({ type: 'bet', amount })
const advance: Step = { type: 'advance' }
const openFinal: Step = { type: 'open-final', isHostPlaying: false }
const openFinalAsPlayer: Step = { type: 'open-final', isHostPlaying: true }
const markFinal = (player: number, bet: number, isRight: boolean): Step => ({ type: 'mark-final', player, bet, isRight })

const wholeBoard = Array.from({ length: 30 }, (_, index) => [open(index % 6, Math.floor(index / 6)), nobody, close]).flat()
const atSecondBoard = () => play([...wholeBoard, advance])
const afterBothBoards = (scores: number[]) =>
  play([
    ...wholeBoard,
    advance,
    ...wholeBoard,
    ...scores.flatMap((score, player) => (score === 0 ? [] : [correct(player, score)])),
  ])
const atFinal = (scores: number[]) => play([advance], afterBothBoards(scores))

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
  expect(stateOf(game)).toMatchObject({ scores: [0, 0, 0], picker: MAYA, played: [], open: null })
  expect(undoStep(game)).toEqual(newGame())
})

describe('the second board', () => {
  test('has every clue available at double value, with the same name picking', () => {
    const robPicks = play([open(0, 0), right(ROB), close, ...wholeBoard.slice(3), advance])
    const state = stateOf(robPicks)
    expect(state).toMatchObject({ board: 1, played: [], picker: ROB, scores: [0, 200, 0] })
    expect(stateOf(play([open(0, 0), right(MAYA)], robPicks)).scores).toEqual([400, 200, 0])
    expect(stateOf(play([open(0, 4), wrong(MAYA)], robPicks)).scores).toEqual([-2000, 200, 0])
  })

  test('cannot start before the first is finished', () => {
    const game = play(wholeBoard.slice(0, -3))
    expect(takeStep(game, advance)).toBe(game)
  })

  test('undo returns to the finished first board', () => {
    expect(stateOf(undoStep(atSecondBoard()))).toMatchObject({ board: 0, open: null })
    expect(isBoardFinished(stateOf(undoStep(atSecondBoard())))).toBe(true)
  })
})

describe('Daily Doubles', () => {
  const DOUBLE = { category: 2, row: 3 }
  const withDoubles = (from = newGame()): Game => ({ ...from, dailyDoubles: from.steps.length > 0 ? [[], [DOUBLE]] : [[DOUBLE]] })

  test.each([
    ['negative', -400, 1000],
    ['low', 600, 1000],
    ['high', 3400, 3400],
  ])('with a %s score the bet is limited on the first board', (_, score, max) => {
    const game = play([correct(MAYA, score), open(2, 3)], withDoubles())
    expect(dailyDoubleBetLimits(stateOf(game), MAYA)).toEqual({ min: 5, max })
    expect(takeStep(game, bet(4))).toBe(game)
    expect(takeStep(game, bet(max + 1))).toBe(game)
    expect(takeStep(game, bet(5.5))).toBe(game)
    expect(stateOf(play([bet(5), right(MAYA)], game)).scores[MAYA]).toBe(score + 5)
    expect(stateOf(play([bet(max), wrong(MAYA)], game)).scores[MAYA]).toBe(score - max)
  })

  test('the second board allows a bet up to its own top value', () => {
    const game = play([open(2, 3)], withDoubles(atSecondBoard()))
    expect(dailyDoubleBetLimits(stateOf(game), MAYA)).toEqual({ min: 5, max: 2000 })
  })

  test('only the name who picked it answers, and a miss shows the answer', () => {
    const game = play([open(2, 3), bet(300)], withDoubles())
    expect(takeStep(game, right(ROB))).toBe(game)
    expect(takeStep(game, nobody)).toBe(game)
    const missed = stateOf(play([wrong(MAYA)], game))
    expect(missed).toMatchObject({ scores: [-300, 0, 0], open: { answerShown: true } })
    expect(stateOf(play([wrong(MAYA), close], game)).picker).toBe(MAYA)
  })

  test('a playing host shows the answer before it is marked', () => {
    const game = play([openAsPlayer(2, 3), bet(300)], withDoubles())
    expect(takeStep(game, right(MAYA))).toBe(game)
    expect(takeStep(game, lock(ROB))).toBe(game)
    const shown = play([show], game)
    expect(takeStep(shown, close)).toBe(shown)
    expect(stateOf(play([right(MAYA), close], shown)).scores).toEqual([300, 0, 0])
  })

  test.each<[string, Step]>([
    ['marking', right(MAYA)],
    ['locking in', lock(MAYA)],
    ['showing the answer', show],
    ['leaving', close],
  ])('%s is refused before the bet', (_, step) => {
    const game = play([openAsPlayer(2, 3)], withDoubles())
    expect(takeStep(game, step)).toBe(game)
  })

  test('undoing a bet asks for it again', () => {
    const waiting = play([open(2, 3)], withDoubles())
    expect(stateOf(undoStep(play([bet(300)], waiting)))).toEqual(stateOf(waiting))
    expect(stateOf(undoStep(play([bet(300), right(MAYA)], waiting))).scores).toEqual([0, 0, 0])
  })
})

describe('the final clue', () => {
  test('only names above $0 take part, marked from the lowest score', () => {
    expect(stateOf(atFinal([900, 0, 300])).final?.participants).toEqual([COUCH, MAYA])
    expect(stateOf(atFinal([-200, 500, 500])).final?.participants).toEqual([ROB, COUCH])
  })

  test.each([openFinal, openFinalAsPlayer])('bets are settled in order and decide the winner', openStep => {
    const shown = play([openStep, show], atFinal([900, 0, 300]))
    expect(takeStep(shown, markFinal(MAYA, 100, true))).toBe(shown)
    expect(takeStep(shown, markFinal(COUCH, 301, true))).toBe(shown)
    expect(takeStep(shown, markFinal(COUCH, -1, true))).toBe(shown)
    expect(takeStep(shown, close)).toBe(shown)
    const finished = stateOf(play([markFinal(COUCH, 300, true), markFinal(MAYA, 900, false), close], shown))
    expect(finished).toMatchObject({ scores: [0, 0, 600], isFinished: true })
    expect(winnersOf(finished)).toEqual([COUCH])
  })

  test('nothing is marked before the answer is shown', () => {
    const game = play([openFinal], atFinal([900, 0, 300]))
    expect(takeStep(game, markFinal(COUCH, 0, true))).toBe(game)
  })

  test('a tie is a shared win', () => {
    const steps = [openFinal, show, markFinal(ROB, 200, true), markFinal(MAYA, 0, false), close]
    expect(winnersOf(stateOf(play(steps, atFinal([700, 500, 0]))))).toEqual([MAYA, ROB])
  })

  test('it is skipped when nobody is above $0', () => {
    const state = stateOf(atFinal([0, -200, -400]))
    expect(state).toMatchObject({ final: null, isFinished: true })
    expect(winnersOf(state)).toEqual([MAYA])
  })

  test('scores can be corrected after the game but not during the final', () => {
    const during = atFinal([900, 0, 300])
    expect(takeStep(during, correct(ROB, 100))).toBe(during)
    const finished = atFinal([0, -200, -400])
    expect(winnersOf(stateOf(play([correct(ROB, 100)], finished)))).toEqual([ROB])
  })

  test('the option to play cannot change once it is open', () => {
    const category = atFinal([900, 0, 300])
    expect(setHostPlaying(category, true).isHostPlaying).toBe(true)
    const opened = play([openFinal], category)
    expect(setHostPlaying(opened, true)).toBe(opened)
  })

  test('every step of the final can be undone', () => {
    const steps = [openFinal, show, markFinal(COUCH, 300, true), markFinal(MAYA, 900, false), close]
    let game = atFinal([900, 0, 300])
    const before = steps.map(step => {
      const state = stateOf(game)
      game = play([step], game)
      return state
    })
    while (before.length > 0) {
      game = undoStep(game)
      expect(stateOf(game)).toEqual(before.pop())
    }
    expect(stateOf(undoStep(game)).final).toBeNull()
  })
})

describe('the countdown', () => {
  test('gives 10 seconds on a clue and 30 on the final', () => {
    expect(startCountdown(play([open(0, 0)]), 1000).countdown).toEqual({ seconds: 10, endsAt: 11000 })
    expect(startCountdown(play([openFinal], atFinal([100, 0, 0])), 1000).countdown).toEqual({
      seconds: 30,
      endsAt: 31000,
    })
  })

  test('changes nothing about the game and cannot be undone as a step', () => {
    const game = play([open(0, 0), wrong(MAYA)])
    const counting = startCountdown(game, 0)
    expect(stateOf(counting)).toEqual(stateOf(game))
    expect(counting.steps).toEqual(game.steps)
  })

  test('keeps running through a miss and stops when the answer is shown', () => {
    const counting = startCountdown(play([open(0, 0)]), 0)
    const missed = play([wrong(MAYA)], counting)
    expect(missed.countdown).toEqual(counting.countdown)
    expect(play([right(ROB)], missed).countdown).toBeUndefined()
    expect(undoStep(counting).countdown).toBeUndefined()
  })

  test('does not start between clues, before a bet or after the answer', () => {
    const between = newGame()
    const beforeBet = play([open(0, 1)], { ...newGame(), dailyDoubles: [[{ category: 0, row: 1 }]] })
    const shown = play([open(0, 0), nobody])
    for (const game of [between, beforeBet, shown]) expect(startCountdown(game, 0)).toBe(game)
  })
})
