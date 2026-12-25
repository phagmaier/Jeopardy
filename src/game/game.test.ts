import { describe, expect, test } from 'vitest'
import {
  type CluePosition, DEFAULT_OPTIONS, type Game, type Move, type Step, canBuzzOnceOpen, canSteal, haveBuzzersOpened, isAnswerVisible, makeMove, setHostPlaying, setReadingTime, speakerIn, stateOf, takeStep, undoSeenStep, undoStep, waitingToSpeak,
} from './game.ts'

const MAYA = 0
const ROB = 1
const COUCH = 2

const newGame = (): Game => ({
  ...DEFAULT_OPTIONS,
  version: 1,
  gameNumber: 1,
  players: ['Maya', 'Rob', 'The Couch'],
  starter: MAYA,
  dailyDoubles: [[{ category: 4, row: 1 }], [{ category: 1, row: 2 }, { category: 4, row: 4 }]],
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
const OPENED_AT = 1_000_000
const openForBuzzes = (category: number, row: number, isHostPlaying = false): Step =>
  ({ type: 'open', category, row, isHostPlaying, openedAt: OPENED_AT })
const lock = (player: number): Step => ({ type: 'lock', player })
const bet = (amount: number): Step => ({ type: 'bet', amount })
const show: Step = { type: 'show' }
const right = (player: number): Step => ({ type: 'right', player })
const wrong = (player: number): Step => ({ type: 'wrong', player })
const nobody: Step = { type: 'nobody' }
const close: Step = { type: 'close' }
const openBuzzers: Step = { type: 'open-buzzers' }
const buzz = (player: number): Step => ({ type: 'buzz', player })
const next: Step = { type: 'next-speaker' }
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

describe('buzzers', () => {
  const namesThatCanBuzz = (game: Game) => {
    const { open, scores } = stateOf(game)
    return open ? [...scores.keys()].filter(player => canBuzzOnceOpen(open, player)) : []
  }

  test('opening a clue opens the buzzers and starts the clock at once', () => {
    const { open } = stateOf(makeMove(newGame(), { type: 'open', category: 0, row: 0 }, OPENED_AT))
    expect(open).toMatchObject({ buzzersOpenAt: OPENED_AT, endsAt: OPENED_AT + 10_000 })
    expect(haveBuzzersOpened(open!, OPENED_AT)).toBe(true)
  })

  test('with the host playing, the buzzers and the clock both wait three seconds', () => {
    const { open } = stateOf(makeMove(setHostPlaying(newGame(), true), { type: 'open', category: 0, row: 0 }, OPENED_AT))
    expect(open).toMatchObject({ buzzersOpenAt: OPENED_AT + 3000, endsAt: OPENED_AT + 13_000 })
    expect(haveBuzzersOpened(open!, OPENED_AT + 2999)).toBe(false)
    expect(haveBuzzersOpened(open!, OPENED_AT + 3000)).toBe(true)
  })

  test('reading time gives a host who isn’t playing the same three seconds, on the clues opened while it is on', () => {
    const openedWith = (game: Game, position: CluePosition) => stateOf(makeMove(game, { type: 'open', ...position }, OPENED_AT)).open!
    const reading = setReadingTime(newGame(), true)
    expect(openedWith(reading, { category: 0, row: 0 })).toMatchObject({
      isHostPlaying: false, buzzersOpenAt: OPENED_AT + 3000, endsAt: OPENED_AT + 13_000,
    })
    expect(openedWith(reading, { category: 4, row: 1 })).toMatchObject({ buzzersOpenAt: null, endsAt: null })
    expect(openedWith(setHostPlaying(reading, true), { category: 0, row: 0 }).buzzersOpenAt).toBe(OPENED_AT + 3000)

    const opened = makeMove(reading, { type: 'open', category: 0, row: 0 }, OPENED_AT)
    expect(setReadingTime(opened, false)).toBe(opened)
    const reopened = undoStep(setReadingTime(play([nobody, close], opened), false))
    expect(stateOf(reopened).open?.buzzersOpenAt).toBe(OPENED_AT + 3000)
    expect(openedWith(setReadingTime(undoStep(opened), false), { category: 0, row: 0 }).buzzersOpenAt).toBe(OPENED_AT)
  })

  test('the first buzz closes the others out, and a miss lets in only the names that haven’t answered', () => {
    const buzzed = play([openForBuzzes(0, 1), buzz(ROB)])
    expect(stateOf(buzzed)).toMatchObject({ scores: [0, 0, 0], open: { buzzed: ROB } })
    for (const player of [MAYA, ROB, COUCH]) expect(takeStep(buzzed, buzz(player))).toBe(buzzed)

    const missed = play([wrong(ROB)], buzzed)
    expect(stateOf(missed).open?.buzzed).toBeNull()
    expect(namesThatCanBuzz(missed)).toEqual([MAYA, COUCH])
    expect(takeStep(missed, buzz(ROB))).toBe(missed)

    const stolen = play([buzz(COUCH), right(COUCH)], missed)
    expect(stateOf(stolen).scores).toEqual([0, -400, 400])
    expect(namesThatCanBuzz(stolen)).toEqual([])
    expect(takeStep(stolen, buzz(MAYA))).toBe(stolen)
  })

  test('only a miss leaves something to steal, for the names that haven’t answered and while nobody is answering', () => {
    const stealers = (...steps: Step[]) => {
      const { open, scores } = stateOf(play(steps))
      return [...scores.keys()].filter(player => canSteal(open!, player))
    }
    expect(stealers(openForBuzzes(0, 0))).toEqual([])
    expect(stealers(openForBuzzes(0, 0), buzz(ROB), wrong(ROB))).toEqual([MAYA, COUCH])
    expect(stealers(openForBuzzes(0, 0), buzz(ROB), wrong(ROB), buzz(MAYA))).toEqual([])
    expect(stealers(openForBuzzes(0, 0), buzz(ROB), wrong(ROB), right(MAYA))).toEqual([])
    expect(stealers(openForBuzzes(0, 0, true), buzz(ROB))).toEqual([])
    expect(stealers(open(4, 1), bet(5), wrong(MAYA))).toEqual([])
  })

  test('marking a name by hand leaves the buzz with the name that has it', () => {
    const state = stateOf(play([openForBuzzes(0, 0), buzz(ROB), wrong(COUCH)]))
    expect(state.open).toMatchObject({ buzzed: ROB, missed: [COUCH] })
  })

  test('with the host playing, buzzes and names locked in by hand share one order until the answer is shown', () => {
    const locked = play([openForBuzzes(0, 2, true), buzz(COUCH), lock(MAYA)])
    expect(stateOf(locked).open).toMatchObject({ locked: [COUCH, MAYA], buzzed: null })
    expect(namesThatCanBuzz(locked)).toEqual([ROB])
    expect(takeStep(locked, buzz(COUCH))).toBe(locked)
    const marked = play([buzz(ROB), show, wrong(COUCH), right(MAYA)], locked)
    expect(stateOf(marked).scores).toEqual([600, 0, -600])
    const shown = play([show], locked)
    expect(takeStep(shown, buzz(ROB))).toBe(shown)
  })

  test('nobody can buzz on a Daily Double, whose clock starts with the bet', () => {
    const picked = makeMove(newGame(), { type: 'open', category: 4, row: 1 }, OPENED_AT)
    expect(stateOf(picked).open).toMatchObject({ buzzersOpenAt: null, endsAt: null })
    const visible = makeMove(picked, { type: 'bet', amount: 100 }, OPENED_AT + 5000)
    expect(stateOf(visible).open).toMatchObject({ buzzersOpenAt: null, endsAt: OPENED_AT + 15_000 })
    expect(namesThatCanBuzz(visible)).toEqual([])
  })

  test('undoing the winning buzz opens the buzzers again', () => {
    const undone = undoStep(play([openForBuzzes(0, 0), buzz(ROB)]))
    expect(namesThatCanBuzz(undone)).toEqual([MAYA, ROB, COUCH])
  })

  test('undoing the last step the host saw drops a later buzz only if it no longer fits', () => {
    const missed = play([openForBuzzes(0, 0), buzz(MAYA), wrong(MAYA)])
    const restored = undoSeenStep(play([buzz(ROB)], missed), missed.steps.length)
    expect(stateOf(restored)).toMatchObject({ scores: [0, 0, 0], open: { buzzed: MAYA, missed: [] } })

    const opened = play([openForBuzzes(0, 0)])
    const closed = undoSeenStep(play([buzz(ROB)], opened), opened.steps.length)
    expect(closed.steps).toEqual([])

    const locked = play([openForBuzzes(0, 0, true), buzz(MAYA)])
    const kept = undoSeenStep(play([buzz(ROB)], locked), locked.steps.length)
    expect(stateOf(kept).open?.locked).toEqual([ROB])
  })

  test('a game saved when the host opened the buzzers and started the clock by hand still resumes', () => {
    const saved = play([open(0, 0), openBuzzers, countdown, buzz(ROB), wrong(ROB)])
    expect(stateOf(saved)).toMatchObject({ scores: [0, -200, 0], open: { endsAt: 11000 } })
    expect(namesThatCanBuzz(saved)).toEqual([MAYA, COUCH])
    const unopened = play([open(0, 0)])
    expect(takeStep(unopened, buzz(ROB))).toBe(unopened)
  })
})

describe('taking turns to speak when the host is playing', () => {
  const queueIn = (game: Game) => {
    const open = stateOf(game).open!
    return { speaker: speakerIn(open), waiting: waitingToSpeak(open) }
  }
  const threeBuzzes = () => play([openForBuzzes(0, 2, true), buzz(COUCH), buzz(MAYA), buzz(ROB)])

  test('three quick buzzes give one speaker and two waiting in order, and each turn moves one along', () => {
    expect(queueIn(play([openForBuzzes(0, 0, true)]))).toEqual({ speaker: undefined, waiting: [] })
    expect(queueIn(threeBuzzes())).toEqual({ speaker: COUCH, waiting: [MAYA, ROB] })
    const second = play([next], threeBuzzes())
    expect(queueIn(second)).toEqual({ speaker: MAYA, waiting: [ROB] })
    const third = play([next], second)
    expect(queueIn(third)).toEqual({ speaker: ROB, waiting: [] })
    expect(takeStep(third, next)).toBe(third)
    expect(queueIn(undoStep(third))).toEqual({ speaker: MAYA, waiting: [ROB] })
    expect(stateOf(third)).toMatchObject({ scores: [0, 0, 0], open: { answerShown: false } })
  })

  test('a name locked in by hand or later on waits behind the others', () => {
    const first = play([openForBuzzes(0, 0, true), buzz(ROB)])
    expect(takeStep(first, next)).toBe(first)
    const second = play([lock(MAYA), next], first)
    expect(queueIn(second)).toEqual({ speaker: MAYA, waiting: [] })
    expect(queueIn(play([buzz(COUCH)], second))).toEqual({ speaker: MAYA, waiting: [COUCH] })
  })

  test('the answer can be shown before everyone has spoken, and marking still follows the lock-in order', () => {
    const shown = play([next, show], threeBuzzes())
    expect(queueIn(shown)).toEqual({ speaker: undefined, waiting: [] })
    expect(takeStep(shown, next)).toBe(shown)
    expect(takeStep(shown, right(MAYA))).toBe(shown)
    const marked = play([wrong(COUCH), right(MAYA)], shown)
    expect(stateOf(marked).scores).toEqual([600, 0, -600])
    expect(takeStep(marked, right(ROB))).toBe(marked)
  })

  test('there are no turns to move on when the host isn’t playing, or on a Daily Double', () => {
    for (const game of [play([openForBuzzes(0, 0), buzz(ROB)]), play([openAsPlayer(4, 1), bet(5)])]) {
      expect(takeStep(game, next)).toBe(game)
    }
    expect(queueIn(play([openForBuzzes(0, 0), buzz(ROB)]))).toEqual({ speaker: ROB, waiting: [] })
  })
})

describe('the countdown to the answer', () => {
  const SHOWN_AT = 2_000_000
  const ANSWER_AT = SHOWN_AT + 3000
  const answerAtAfter = (game: Game, move: Move) => stateOf(makeMove(game, move, SHOWN_AT)).answerAt

  test.each<[string, Step[], Move]>([
    ['a right answer', [open(0, 0)], { type: 'right', player: MAYA }],
    ['the last name’s miss', [open(0, 0), wrong(MAYA), wrong(ROB)], { type: 'wrong', player: COUCH }],
    ['a miss on a Daily Double', [open(4, 1), bet(5)], { type: 'wrong', player: MAYA }],
    ['nobody getting it', [open(0, 0)], { type: 'nobody' }],
    ['nobody stealing after a miss', [open(0, 0), wrong(MAYA)], { type: 'nobody' }],
    ['a playing host with no answers locked in', [openAsPlayer(0, 0)], { type: 'show' }],
  ])('%s reveals the answer and lets the host close the clue immediately', (_, before, move) => {
    const marked = makeMove(play(before), move, SHOWN_AT)
    expect(isAnswerVisible(stateOf(marked), SHOWN_AT)).toBe(true)
    const closed = makeMove(marked, { type: 'close' }, SHOWN_AT)
    expect(stateOf(closed).open).toBeNull()
  })

  test.each<[string, Step[], Move]>([
    ['a playing host with a locked answer', [openAsPlayer(0, 0), lock(ROB)], { type: 'show' }],
    ['a playing host on a Daily Double', [openAsPlayer(4, 1), bet(5)], { type: 'show' }],
  ])('%s shows the answer three seconds later', (_, before, move) => {
    const shown = makeMove(play(before), move, SHOWN_AT)
    expect(stateOf(shown).answerAt).toBe(ANSWER_AT)
    expect(isAnswerVisible(stateOf(shown), ANSWER_AT - 1)).toBe(false)
    expect(isAnswerVisible(stateOf(shown), ANSWER_AT)).toBe(true)
  })

  test('a miss that leaves someone to try starts no countdown', () => {
    expect(answerAtAfter(play([open(0, 0)]), { type: 'wrong', player: MAYA })).toBeNull()
  })

  test('only undo works until the answer appears, and marking it doesn’t start another countdown', () => {
    const shown = makeMove(play([openAsPlayer(0, 0), lock(ROB)]), { type: 'show' }, SHOWN_AT)
    const markRob: Move = { type: 'right', player: ROB }
    expect(makeMove(shown, markRob, ANSWER_AT - 1)).toBe(shown)
    expect(stateOf(undoStep(shown))).toMatchObject({ answerAt: null, open: { answerShown: false, locked: [ROB] } })
    const marked = makeMove(shown, markRob, ANSWER_AT)
    expect(stateOf(marked)).toMatchObject({ scores: [0, 200, 0], answerAt: ANSWER_AT })
    expect(stateOf(makeMove(marked, { type: 'close' }, ANSWER_AT))).toMatchObject({ open: null, answerAt: null })
  })

  test('the final answer waits too, and the bets after it', () => {
    const shown = makeMove(play([startFinal], bothBoards()), { type: 'show' }, SHOWN_AT)
    expect(stateOf(shown)).toMatchObject({ answerAt: ANSWER_AT, final: { phase: 'marking' } })
    expect(makeMove(shown, { type: 'bet', amount: 0 }, ANSWER_AT - 1)).toBe(shown)
    expect(stateOf(makeMove(shown, { type: 'bet', amount: 0 }, ANSWER_AT)).final).toMatchObject({ bet: 0 })
  })

  test('a game saved before there was a countdown shows its answer at once', () => {
    expect(isAnswerVisible(stateOf(play([open(0, 0), nobody])), 0)).toBe(true)
  })
})

describe('Daily Doubles', () => {
  test.each([
    [-300, 1000],
    [200, 1000],
    [2500, 2500],
  ])('with a score of $%i the picker can bet $5 through $%i', (score, maximum) => {
    const game = play([correct(MAYA, score), open(4, 1)])
    for (const amount of [4, 5.5, maximum + 1]) expect(takeStep(game, bet(amount))).toBe(game)
    expect(stateOf(play([bet(5), wrong(MAYA)], game)).scores).toEqual([score - 5, 0, 0])
    expect(stateOf(play([bet(maximum), right(MAYA)], game)).scores).toEqual([score + maximum, 0, 0])
  })

  test('only the picker answers, and a miss costs the bet without a steal', () => {
    const picked = play([open(0, 0), right(ROB), close, open(4, 1)])
    for (const step of [right(ROB), wrong(ROB), nobody, close]) expect(takeStep(picked, step)).toBe(picked)
    const wagered = play([bet(750)], picked)
    for (const step of [bet(5), right(MAYA), wrong(COUCH), nobody]) expect(takeStep(wagered, step)).toBe(wagered)
    const missed = play([wrong(ROB)], wagered)
    expect(stateOf(missed).open?.answerShown).toBe(true)
    expect(takeStep(missed, right(MAYA))).toBe(missed)
    expect(stateOf(play([close], missed))).toMatchObject({ scores: [0, -550, 0], picker: ROB })
  })

  test('a playing host reveals after the bet and must mark just the picker', () => {
    const picked = play([openAsPlayer(4, 1)])
    expect(takeStep(picked, show)).toBe(picked)
    const wagered = play([bet(625)], picked)
    expect(stateOf(wagered).open?.answerShown).toBe(false)
    for (const step of [lock(ROB), lock(MAYA), right(MAYA), wrong(MAYA)]) expect(takeStep(wagered, step)).toBe(wagered)
    const revealed = play([show], wagered)
    expect(takeStep(revealed, close)).toBe(revealed)
    expect(takeStep(revealed, right(ROB))).toBe(revealed)
    expect(stateOf(play([right(MAYA), close], revealed)).scores).toEqual([625, 0, 0])
    expect(stateOf(play([wrong(MAYA), close], revealed)).scores).toEqual([-625, 0, 0])
  })

  test('undoing a bet hides the clue again and allows a different bet', () => {
    const picked = play([open(4, 1)])
    const undone = undoStep(play([bet(500)], picked))
    expect(stateOf(undone).open?.dailyDouble?.bet).toBeNull()
    expect(takeStep(undone, right(MAYA))).toBe(undone)
    expect(stateOf(play([bet(100), right(MAYA)], undone)).scores).toEqual([100, 0, 0])
    expect(takeStep(play([open(0, 1)]), bet(100)).steps).toEqual([open(0, 1)])
  })
})

test('closing the first board opens a fresh doubled board with the same scores and picker', () => {
  let game = newGame()
  for (let category = 0; category < 6; category++) {
    for (let row = 0; row < 5; row++) {
      game = play([open(category, row)], game)
      if (category === 4 && row === 1) game = play([bet(400)], game)
      game = play([right(ROB), close], game)
    }
  }
  expect(stateOf(game)).toMatchObject({ board: 1, played: [], picker: ROB, scores: [0, 18000, 0] })
  const previous = stateOf(undoStep(game))
  expect(previous.board).toBe(0)
  expect(previous.played).toHaveLength(29)
  expect(previous.open).toMatchObject({ category: 5, row: 4, winner: ROB })

  game = play([correct(ROB, -100)], game)
  for (let category = 0; category < 6; category++) {
    for (let row = 0; row < 5; row++) {
      game = play([open(category, row)], game)
      const isDouble = (category === 1 && row === 2) || (category === 4 && row === 4)
      if (isDouble) {
        expect(takeStep(game, bet(2001))).toBe(game)
        game = play([bet(2000)], game)
      }
      const before = stateOf(game).scores[ROB]!
      game = play([wrong(ROB)], game)
      expect(stateOf(game).scores[ROB]).toBe(before - (isDouble ? 2000 : (row + 1) * 400))
      if (!isDouble) game = play([nobody], game)
      game = play([close], game)
    }
  }
  expect(stateOf(game)).toMatchObject({
    scores: [0, -36900, 0],
    final: { phase: 'result', skipped: true, winners: [MAYA, COUCH] },
  })
  expect(takeStep(game, startFinal)).toBe(game)
})

const startFinal: Step = { type: 'final', startedAt: 1000, isHostPlaying: true }
const countdown: Step = { type: 'countdown', startedAt: 1000 }

test('the ten-second clock runs only on a visible, unanswered clue and never scores it', () => {
  const picked = play([open(4, 1)])
  expect(takeStep(picked, countdown)).toBe(picked)
  const timed = play([bet(50), countdown], picked)
  expect(stateOf(timed)).toMatchObject({ scores: [0, 0, 0], open: { endsAt: 11000, answerShown: false } })
  expect(stateOf(undoStep(timed)).open?.endsAt).toBeNull()
  const regular = play([open(0, 0), countdown, wrong(ROB)])
  expect(stateOf(regular)).toMatchObject({ scores: [0, -200, 0], open: { endsAt: 11000, answerShown: false } })
  expect(takeStep(regular, countdown)).toBe(regular)
  const answered = play([right(MAYA)], regular)
  expect(takeStep(answered, countdown)).toBe(answered)
  expect(stateOf(play([close, open(0, 1)], answered)).open?.endsAt).toBeNull()
})

function bothBoards() {
  const game = newGame()
  for (const doubles of game.dailyDoubles) {
    for (let category = 0; category < 6; category++) {
      for (let row = 0; row < 5; row++) {
        game.steps.push(open(category, row))
        if (doubles.some(position => position.category === category && position.row === row)) {
          game.steps.push(bet(100), right(MAYA))
        } else {
          game.steps.push(nobody)
        }
        game.steps.push(close)
      }
    }
  }
  return game
}

describe('final clue', () => {
  test('only positive scores qualify and undoing a correction restores eligibility', () => {
    const category = play([correct(ROB, -100)], bothBoards())
    expect(stateOf(category).final).toEqual({ phase: 'category', order: [MAYA] })
    const skipped = play([correct(MAYA, -50)], category)
    expect(stateOf(skipped).final).toEqual({ phase: 'result', skipped: true, winners: [COUCH] })
    expect(stateOf(undoStep(skipped))).toEqual(stateOf(category))
    expect(stateOf(undoStep(bothBoards())).open).toMatchObject({ category: 5, row: 4 })
  })

  test('opening starts thirty seconds, and only showing the answer enables bets', () => {
    const category = setHostPlaying(bothBoards(), true)
    expect(takeStep(newGame(), startFinal)).toEqual(newGame())
    expect(takeStep(category, show)).toBe(category)
    const writing = play([startFinal], category)
    expect(stateOf(writing)).toMatchObject({
      scores: [300, 0, 0],
      final: { phase: 'writing', endsAt: 31000, isHostPlaying: true },
    })
    expect(setHostPlaying(writing, false)).toBe(writing)
    for (const step of [startFinal, countdown, bet(1), lock(MAYA), right(MAYA), correct(ROB, 100)]) {
      expect(takeStep(writing, step)).toBe(writing)
    }
    const revealed = play([show], writing)
    expect(stateOf(undoStep(revealed))).toEqual(stateOf(writing))
    expect(stateOf(play([bet(0), wrong(MAYA)], revealed))).toMatchObject({
      scores: [300, 0, 0], final: { phase: 'result', skipped: false, winners: [MAYA] },
    })
  })

  test('marking follows the original scores even after a lead change, with bets and marks undone separately', () => {
    const revealed = play([correct(ROB, 250), correct(COUCH, 280), startFinal, show], bothBoards())
    for (const step of [bet(-1), bet(1.5), bet(251), wrong(ROB), show]) expect(takeStep(revealed, step)).toBe(revealed)
    const wagered = play([bet(250)], revealed)
    for (const step of [bet(0), right(MAYA), wrong(COUCH)]) expect(takeStep(wagered, step)).toBe(wagered)
    const first = play([right(ROB)], wagered)
    expect(stateOf(first).scores).toEqual([300, 500, 280])
    expect(stateOf(undoStep(first))).toEqual(stateOf(wagered))
    expect(stateOf(undoStep(wagered))).toEqual(stateOf(revealed))
    const tie = play([bet(80), wrong(COUCH), bet(200), right(MAYA)], first)
    expect(stateOf(tie)).toMatchObject({
      scores: [500, 500, 200], final: { phase: 'result', skipped: false, winners: [MAYA, ROB] },
    })
    expect(takeStep(tie, bet(10))).toBe(tie)
    expect(stateOf(play([wrong(MAYA)], undoStep(tie))).final).toMatchObject({ winners: [ROB] })
  })
})

describe('the latest mark', () => {
  const markIn = (game: Game) => stateOf(game).mark

  test('a miss and the steal after it each report their own name and value', () => {
    const missed = play([open(0, 2), wrong(MAYA)])
    expect(markIn(missed)).toEqual({ player: MAYA, isRight: false, amount: 600 })
    expect(markIn(play([right(ROB)], missed))).toEqual({ player: ROB, isRight: true, amount: 600 })
  })

  test('a Daily Double reports the bet, not the value on the board', () => {
    const lost = play([open(0, 0), right(ROB), close, open(4, 1), bet(150), wrong(ROB)])
    expect(markIn(lost)).toEqual({ player: ROB, isRight: false, amount: 150 })
  })

  test('the final reports each bet, and a bet of nothing still has a verdict', () => {
    const marking = play([correct(ROB, 500), { type: 'final', startedAt: 0, isHostPlaying: false }, show], bothBoards())
    const first = play([bet(0), wrong(MAYA)], marking)
    expect(markIn(first)).toEqual({ player: MAYA, isRight: false, amount: 0 })
    expect(markIn(play([bet(500), right(ROB)], first))).toEqual({ player: ROB, isRight: true, amount: 500 })
  })

  test('it’s gone after any other step, including a score correction', () => {
    const closed = play([open(0, 0), right(ROB), close])
    expect(markIn(closed)).toBeNull()
    expect(markIn(play([correct(ROB, 900)], closed))).toBeNull()
  })
})

test('undo goes back through every kind of step to the start', () => {
  const steps = [
    open(0, 0), wrong(MAYA), right(ROB), close,
    correct(COUCH, 1200),
    open(5, 4), wrong(COUCH), wrong(ROB), wrong(MAYA), close,
    open(2, 2), nobody, close,
    openAsPlayer(3, 3), lock(ROB), lock(MAYA), show, wrong(ROB), right(MAYA), close,
    openForBuzzes(1, 1), buzz(ROB), wrong(ROB), buzz(MAYA), right(MAYA), close,
    openForBuzzes(1, 2, true), buzz(COUCH), lock(MAYA), next, show, wrong(COUCH), right(MAYA), close,
    openForBuzzes(1, 3, true), buzz(COUCH), show, right(COUCH), close,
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
  expect(stateOf(game)).toMatchObject({ board: 0, scores: [0, 0, 0], picker: MAYA, played: [], open: null, final: null })
  expect(undoStep(game)).toEqual(newGame())
})
