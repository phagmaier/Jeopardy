import { describe, expect, test } from 'vitest'
import { DEFAULT_OPTIONS, type Game, type Step, stateOf, takeStep, undoStep } from '../game/game.ts'
import { type CueHistory, type Moment, firstMoment, followCues, momentOf } from './cues.ts'

const MAYA = 0
const ROB = 1
const quiet: Moment = { step: 7, isConnected: true, namesInLine: 0, mark: null, isOver: false, isPodiumShown: false }
const next: Moment = { ...quiet, step: 8 }
const buzzed: Moment = { ...next, namesInLine: 1 }
const right: Moment = { ...next, mark: { player: MAYA, isRight: true, amount: 400 } }
const lastMark: Moment = { ...right, isOver: true }
const podium: Moment = { ...lastMark, isPodiumShown: true }

const cuesHeard = (first: Moment, ...later: Moment[]) => {
  const heard: CueHistory['cue'][] = []
  later.reduce<CueHistory>((history, moment) => {
    const followed = followCues(history, moment)
    heard.push(followed.cue)
    return followed
  }, firstMoment(first))
  return heard
}

const newGame = (isHostPlaying: boolean): Game => ({
  ...DEFAULT_OPTIONS,
  isHostPlaying,
  version: 1,
  gameNumber: 1,
  players: ['Maya', 'Rob', 'The Couch'],
  starter: MAYA,
  dailyDoubles: [[{ category: 4, row: 1 }], [{ category: 1, row: 2 }, { category: 4, row: 4 }]],
  steps: [],
})
const momentIn = (game: Game) => momentOf(game.steps.length, stateOf(game), true, false)

function cuesFor(steps: Step[], isHostPlaying = false) {
  const games = [newGame(isHostPlaying)]
  for (const step of steps) {
    const before = games.at(-1)!
    const after = takeStep(before, step)
    expect(after, `${JSON.stringify(step)} should be allowed`).not.toBe(before)
    games.push(after)
  }
  const [first, ...later] = games.map(momentIn)
  return cuesHeard(first!, ...later).map((cue, index) => [steps[index]!.type, cue])
}

describe('a screen that watches the game', () => {
  test('hears each buzz and each mark, and nothing for the other steps', () => {
    expect(cuesFor([
      { type: 'open', category: 0, row: 0, isHostPlaying: false, openedAt: 0 },
      { type: 'buzz', player: MAYA },
      { type: 'wrong', player: MAYA },
      { type: 'buzz', player: ROB },
      { type: 'right', player: ROB },
      { type: 'close' },
      { type: 'correct', player: MAYA, score: 500 },
      { type: 'open', category: 1, row: 0 },
      { type: 'nobody' },
    ])).toEqual([
      ['open', null], ['buzz', 'buzz'], ['wrong', 'wrong'], ['buzz', 'buzz'], ['right', 'right'], ['close', null],
      ['correct', null], ['open', null], ['nobody', null],
    ])
  })

  test('hears every name join the line when the host plays, but not the line moving along', () => {
    expect(cuesFor([
      { type: 'open', category: 0, row: 0, isHostPlaying: true, openedAt: 0 },
      { type: 'buzz', player: ROB },
      { type: 'lock', player: MAYA },
      { type: 'next-speaker' },
      { type: 'show' },
      { type: 'wrong', player: ROB },
      { type: 'right', player: MAYA },
    ], true)).toEqual([
      ['open', null], ['buzz', 'buzz'], ['lock', 'buzz'], ['next-speaker', null], ['show', null], ['wrong', 'wrong'], ['right', 'right'],
    ])
  })

  test('hears the last mark at once and the victory only when the podium appears', () => {
    expect(cuesHeard(quiet, lastMark, lastMark, podium, podium)).toEqual(['right', null, 'victory', null])
  })

  test('hears the victory straight away when the final is skipped', () => {
    expect(cuesHeard(quiet, { ...podium, mark: null }, { ...podium, mark: null })).toEqual(['victory', null])
  })

  test('hears a cue only once, however often the screen redraws', () => {
    expect(cuesHeard(quiet, buzzed, buzzed, buzzed)).toEqual(['buzz', null, null])
  })
})

test.each([
  ['a refresh after a buzz', [buzzed, buzzed]],
  ['a refresh after a mark', [right, right]],
  ['a refresh during the last score change', [lastMark, podium]],
  ['a refresh on the podium', [podium, podium]],
  ['undoing a mark that leaves a name buzzed in', [right, { ...buzzed, step: 7 }]],
  ['undoing the result', [podium, { ...right, step: 7 }]],
  ['several missed steps that end in a buzz', [{ ...quiet, step: 5 }, buzzed]],
  ['several missed steps that end in a mark', [{ ...quiet, step: 5 }, right]],
  ['several missed steps that end on the podium', [{ ...quiet, step: 5 }, podium]],
  ['a buzz while the screen was disconnected', [quiet, { ...quiet, isConnected: false }, buzzed]],
  ['a mark while the screen was disconnected', [quiet, { ...quiet, isConnected: false }, right]],
  ['the last mark while the screen was disconnected', [quiet, { ...quiet, isConnected: false }, lastMark, podium]],
  ['a new game after a finished one', [podium, { ...quiet, step: 0 }]],
] satisfies [string, [Moment, ...Moment[]]][])('%s is silent', (_, [first, ...later]) => {
  expect(cuesHeard(first, ...later).filter(cue => cue !== null)).toEqual([])
})

test('undoing the last mark while its change still shows cancels the victory', () => {
  expect(cuesHeard(quiet, lastMark, quiet, right)).toEqual(['right', null, 'right'])
})

test('a mark that is undone and made again is heard again', () => {
  const opened = takeStep(newGame(false), { type: 'open', category: 0, row: 0, isHostPlaying: false, openedAt: 0 })
  const marked = takeStep(opened, { type: 'wrong', player: ROB })
  expect(cuesHeard(...([opened, marked, undoStep(marked), marked].map(momentIn) as [Moment, ...Moment[]]))).toEqual(['wrong', null, 'wrong'])
})
