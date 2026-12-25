import { expect, test, vi } from 'vitest'
import { gameNumbers } from '../bank/bank.ts'
import { DEFAULT_OPTIONS, type Game, type Step, stateOf, undoStep } from '../game/game.ts'
import { type Look, looksOf, usualLooks } from '../game/looks.ts'
import { loadGame, parseGame } from './savedGame.ts'

const game: Game = {
  ...DEFAULT_OPTIONS,
  version: 1,
  gameNumber: gameNumbers[0]!,
  players: ['Maya', 'Rob'],
  starter: 1,
  isHostPlaying: true,
  dailyDoubles: [[{ category: 0, row: 1 }], [{ category: 1, row: 1 }, { category: 2, row: 4 }]],
  steps: [{ type: 'open', category: 0, row: 0, isHostPlaying: true }, { type: 'lock', player: 0 }],
}

test('a game in the middle of a clue survives saving', () => {
  expect(parseGame(JSON.stringify(game))?.game).toEqual(game)
})

test('a saved bet keeps its placement and the answer hidden across a reload', () => {
  const saved: Game = {
    ...game,
    steps: [{ type: 'open', category: 0, row: 1, isHostPlaying: true }, { type: 'bet', amount: 730 }],
  }
  const restored = parseGame(JSON.stringify(saved))?.game
  expect(restored).toEqual(saved)
  expect(restored && stateOf(restored).open).toMatchObject({ dailyDouble: { bet: 730 }, answerShown: false })
})

test('games already saved on the laptop stay readable', () => {
  const saved =
    '{"version":1,"players":["Maya","Rob"],"starter":0,"steps":[' +
    '{"type":"open","category":0,"row":1},{"type":"wrong","player":0},{"type":"right","player":1},{"type":"close"},' +
    '{"type":"correct","player":0,"score":100},{"type":"open","category":5,"row":4},{"type":"nobody"}]}'
  const restored = parseGame(saved)?.game
  expect(restored).toMatchObject(DEFAULT_OPTIONS)
  expect(restored?.gameNumber).toBe(1)
  expect(restored && stateOf(restored)).toMatchObject({
    scores: [100, 400],
    picker: 1,
    played: [{ category: 0, row: 1 }],
    open: { category: 5, row: 4, isHostPlaying: false, locked: [], missed: [], winner: null, answerShown: true },
  })
})

test('chosen looks survive saving, and a game saved without any shows the usual faces', () => {
  const looks: Look[] = [{ avatar: 'robot', color: 'lime' }, { avatar: 'smiley', color: 'violet' }]
  expect(parseGame(JSON.stringify({ ...game, looks }))?.game).toEqual({ ...game, looks })
  const older = parseGame(JSON.stringify(game))?.game
  expect(older && looksOf(older)).toEqual(usualLooks(2))
})

test.each([
  ['an avatar this version doesn’t know', [{ avatar: 'dragon', color: 'lime' }, { avatar: 'cat', color: 'red' }]],
  ['a color this version doesn’t know', [{ avatar: 'bear', color: 'plaid' }, { avatar: 'cat', color: 'red' }]],
  ['one look for two names', [{ avatar: 'bear', color: 'lime' }]],
  ['the same avatar twice', [{ avatar: 'bear', color: 'lime' }, { avatar: 'bear', color: 'red' }]],
  ['the same color twice', [{ avatar: 'bear', color: 'lime' }, { avatar: 'cat', color: 'lime' }]],
  ['something that isn’t a list', 'bear'],
  ['a missing look', [null, { avatar: 'cat', color: 'red' }]],
])('a game saved with %s still resumes, with the usual faces', (_, looks) => {
  const restored = parseGame(JSON.stringify({ ...game, looks }))?.game
  expect(restored).toEqual(game)
  expect(restored && looksOf(restored)).toEqual(usualLooks(2))
})

test('only the host persists legacy placements and refresh keeps them before any move', () => {
  const legacy = JSON.stringify({ ...game, dailyDoubles: undefined })
  let saved = legacy
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  vi.stubGlobal('localStorage', {
    getItem: () => saved,
    setItem: (_key: string, text: string) => { saved = text },
  })
  try {
    loadGame('board')
    expect(saved).toBe(legacy)
    const initial = loadGame('host')
    expect(initial.game?.dailyDoubles[0]).toHaveLength(1)
    random.mockReturnValue(0.99)
    expect(loadGame('host').game).toEqual(initial.game)
    expect(loadGame('board').game).toEqual(initial.game)
  } finally {
    random.mockRestore()
    vi.unstubAllGlobals()
  }
})

test('a failed migration write keeps the game playable and warns the host', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => JSON.stringify({ ...game, dailyDoubles: undefined }),
    setItem: () => { throw new Error('Storage unavailable') },
  })
  try {
    const restored = loadGame('host')
    expect(restored.canSave).toBe(false)
    expect(restored.game && stateOf(restored.game).open?.locked).toEqual([0])
  } finally {
    vi.unstubAllGlobals()
  }
})

test('undo makes a Daily Double available again on an exhausted legacy board', () => {
  const steps: Step[] = []
  for (let category = 0; category < 6; category++) {
    for (let row = 1; row < 5; row++) {
      steps.push({ type: 'open', category, row }, { type: 'nobody' }, { type: 'close' })
    }
  }
  const migrated = parseGame(JSON.stringify({ ...game, dailyDoubles: undefined, steps }))?.game
  if (!migrated) throw new Error('Could not resume a legal first board')
  const reopened = undoStep(undoStep(migrated))
  expect(stateOf(reopened).open?.dailyDouble).toBeNull()
  expect(parseGame(JSON.stringify(reopened))?.game).toEqual(reopened)
  const beforePick = undoStep(reopened)
  expect(beforePick.dailyDoubles[0]).toEqual([{ category: 5, row: 4 }])
  expect(parseGame(JSON.stringify(beforePick))?.game).toEqual(beforePick)
})

test.each([
  ['nothing saved', null],
  ['broken text', '{'],
  ['another version', JSON.stringify({ ...game, version: 2 })],
  ['a missing starter', JSON.stringify({ ...game, starter: 2 })],
  ['a starter saved as text', JSON.stringify({ ...game, starter: '1' })],
  ['unknown rules', JSON.stringify({ ...game, rules: 'house' })],
  ['an unknown length', JSON.stringify({ ...game, length: 3 })],
  ['a broken game number', JSON.stringify({ ...game, gameNumber: 'one' })],
  ['no first-board Daily Double with eligible clues', JSON.stringify({ ...game, dailyDoubles: [[], game.dailyDoubles[1]] })],
  ['a Daily Double in the cheapest row', JSON.stringify({ ...game, dailyDoubles: [[{ category: 1, row: 0 }], game.dailyDoubles[1]] })],
  ['two in the same category', JSON.stringify({ ...game, dailyDoubles: [game.dailyDoubles[0], [{ category: 2, row: 1 }, { category: 2, row: 3 }]] })],
  ['steps that break the rules', JSON.stringify({ ...game, steps: [{ type: 'close' }] })],
])('%s is not restored', (_, text) => {
  expect(parseGame(text)).toBeNull()
})

test('a game missing from the bank is kept as unreadable', () => {
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ ...game, gameNumber: 999 }) })
  try {
    expect(loadGame('host')).toMatchObject({ game: null, isUnreadable: true })
  } finally {
    vi.unstubAllGlobals()
  }
})
