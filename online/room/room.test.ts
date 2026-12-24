import { expect, test } from 'vitest'
import type { BankGame, Category, Clue } from '../../src/bank/format.ts'
import type { Move } from '../../src/game/game.ts'
import type { Action } from './messages.ts'
import { type HostRoomView, type RoomState, applyAction as applyActionIn, newRoom, viewFor as viewForViewer } from './room.ts'

const HOST = 'host-key'
const everyone = new Set([HOST, 'phone-1', 'phone-2', 'phone-3'])

const testClue = (place: string): Clue => ({ text: `Clue ${place}`, answer: `Answer ${place}`, accept: [], source: '', checked: '' })
const testCategories = (board: number): Category[] =>
  Array.from({ length: 6 }, (_, category) => ({
    topic: 'NBA',
    title: `Category ${board}-${category}`,
    clues: Array.from({ length: 5 }, (_, row) => testClue(`${board}-${category}-${row}`)),
  }))
const bank: BankGame = {
  number: 3,
  boards: [testCategories(0), testCategories(1)],
  final: { topic: 'NBA', title: 'Final category', clue: testClue('final') },
}

const NOW = 1_000_000
const applyAction = (room: RoomState, key: string, action: Action) =>
  applyActionIn(room, key, action, { now: NOW, gameNumbers: [3, 4] })
const viewFor = (room: RoomState, key: string, connectedKeys: Set<string>) =>
  viewForViewer(room, { key, isBoard: false }, { bank, connectedKeys, urlOf: file => file })
const hostView = (room: RoomState) => viewFor(room, HOST, everyone) as HostRoomView

function play(...turns: [key: string, action: Action][]): RoomState {
  return turns.reduce((room, [key, action]) => {
    const result = applyAction(room, key, action)
    if ('problem' in result) throw new Error(result.problem)
    return result
  }, newRoom(HOST, 3))
}

const idOf = (room: RoomState, name: string) => room.players.find(player => player.name === name)!.id
const namesIn = (room: RoomState, key: string) => viewFor(room, key, everyone).players.map(({ name }) => name)
const problemOf = (room: RoomState, key: string, action: Action) => {
  const result = applyAction(room, key, action)
  return 'problem' in result ? result.problem : null
}

const twoPlayers = () => play(['phone-1', { type: 'join', name: ' Maya ' }], ['phone-2', { type: 'join', name: 'Rob' }])

test('every device sees the same names, and each knows its own', () => {
  const room = twoPlayers()
  for (const key of [HOST, 'phone-1', 'phone-2', 'phone-3']) expect(namesIn(room, key)).toEqual(['Maya', 'Rob'])
  expect(viewFor(room, HOST, everyone)).toMatchObject({ role: 'host' })
  expect(viewFor(room, 'phone-1', everyone)).toMatchObject({ role: 'player', you: idOf(room, 'Maya') })
  expect(viewFor(room, 'phone-3', everyone)).toMatchObject({ role: 'visitor' })
})

test('a device key and the game number stay out of the views that don’t need them', () => {
  const room = twoPlayers()
  expect(hostView(room).gameNumber).toBe(3)
  for (const key of [HOST, 'phone-1', 'phone-3']) {
    expect(JSON.stringify(viewFor(room, key, everyone))).not.toMatch(/phone-|host-key/)
  }
  expect(viewFor(room, 'phone-1', everyone)).not.toHaveProperty('gameNumber')
})

test('the host sees which names have a device and which are connected', () => {
  const room = play(
    ['phone-1', { type: 'join', name: 'Maya' }],
    ['phone-2', { type: 'join', name: 'Rob' }],
    [HOST, { type: 'add', name: 'Lee' }],
    ['phone-3', { type: 'share', player: 1 }],
  )
  expect(viewFor(room, HOST, new Set([HOST, 'phone-1', 'phone-3'])).players).toMatchObject([
    { name: 'Maya', devices: 2, connected: 2 },
    { name: 'Rob', devices: 1, connected: 0 },
    { name: 'Lee', devices: 0, connected: 0 },
  ])
})

test('typing a name the host entered claims it, but a name with a device has to be chosen', () => {
  const room = play([HOST, { type: 'add', name: 'Maya' }])
  const claimed = applyAction(room, 'phone-1', { type: 'join', name: 'maya' }) as RoomState
  expect(claimed.players).toMatchObject([{ name: 'Maya', devices: ['phone-1'] }])
  expect(problemOf(claimed, 'phone-2', { type: 'join', name: 'MAYA' })).toContain('Maya')
  const shared = applyAction(claimed, 'phone-2', { type: 'share', player: idOf(claimed, 'Maya') }) as RoomState
  expect(shared.players).toMatchObject([{ name: 'Maya', devices: ['phone-1', 'phone-2'] }])
})

test('a seventh name is refused, and sharing one of the six is not', () => {
  const room = play(...['A', 'B', 'C', 'D', 'E', 'F'].map((name): [string, Action] => [HOST, { type: 'add', name }]))
  expect(problemOf(room, 'phone-1', { type: 'join', name: 'G' })).toContain('6')
  expect(problemOf(room, HOST, { type: 'add', name: 'G' })).toContain('6')
  expect(problemOf(room, 'phone-1', { type: 'share', player: idOf(room, 'F') })).toBeNull()
})

test.each([
  ['blank', '  '],
  ['longer than 20 characters', 'x'.repeat(21)],
  ['already used, in another case', 'rob'],
])('a name that is %s is refused when joining, adding and renaming', (_, name) => {
  const room = twoPlayers()
  expect(problemOf(room, 'phone-3', { type: 'join', name })).not.toBeNull()
  expect(problemOf(room, HOST, { type: 'add', name })).not.toBeNull()
  expect(problemOf(room, HOST, { type: 'rename', player: idOf(room, 'Maya'), name })).not.toBeNull()
})

test('a renamed name keeps its device and can change its own case', () => {
  const room = twoPlayers()
  const renamed = applyAction(room, HOST, { type: 'rename', player: idOf(room, 'Maya'), name: 'MAYA' }) as RoomState
  expect(namesIn(renamed, HOST)).toEqual(['MAYA', 'Rob'])
  expect(viewFor(renamed, 'phone-1', everyone)).toMatchObject({ role: 'player', you: idOf(room, 'Maya') })
})

test('removing a name frees its device to join again', () => {
  const room = twoPlayers()
  const removed = applyAction(room, HOST, { type: 'remove', player: idOf(room, 'Maya') }) as RoomState
  expect(namesIn(removed, HOST)).toEqual(['Rob'])
  expect(viewFor(removed, 'phone-1', everyone).role).toBe('visitor')
  expect(problemOf(removed, 'phone-1', { type: 'join', name: 'Maya' })).toBeNull()
})

test('leaving keeps the name for another device', () => {
  const room = twoPlayers()
  const left = applyAction(room, 'phone-1', { type: 'leave' }) as RoomState
  expect(viewFor(left, 'phone-1', everyone).role).toBe('visitor')
  expect(left.players).toMatchObject([{ name: 'Maya', devices: [] }, { name: 'Rob', devices: ['phone-2'] }])
})

test('the first name starts until the host picks another, and removing the starter falls back to the first', () => {
  const room = twoPlayers()
  expect(room.starterId).toBe(idOf(room, 'Maya'))
  const picked = applyAction(room, HOST, { type: 'starter', player: idOf(room, 'Rob') }) as RoomState
  expect(picked.starterId).toBe(idOf(room, 'Rob'))
  const removed = applyAction(picked, HOST, { type: 'remove', player: idOf(room, 'Rob') }) as RoomState
  expect(removed.starterId).toBe(idOf(room, 'Maya'))
  const empty = applyAction(removed, HOST, { type: 'remove', player: idOf(room, 'Maya') }) as RoomState
  expect(empty.starterId).toBeNull()
})

test.each<[string, Action]>([
  ['add a name', { type: 'add', name: 'Lee' }],
  ['rename', { type: 'rename', player: 1, name: 'Lee' }],
  ['remove', { type: 'remove', player: 1 }],
  ['pick who starts', { type: 'starter', player: 2 }],
])('only the host can %s', (_, action) => {
  const room = twoPlayers()
  expect(problemOf(room, 'phone-1', action)).not.toBeNull()
  expect(problemOf(room, 'phone-3', action)).not.toBeNull()
  expect(problemOf(room, HOST, action)).toBeNull()
})

test('a device holds one name at a time, and the host’s device holds none', () => {
  const room = twoPlayers()
  expect(applyAction(room, 'phone-1', { type: 'join', name: 'Lee' })).toBe(room)
  expect(applyAction(room, 'phone-1', { type: 'share', player: idOf(room, 'Rob') })).toBe(room)
  expect(applyAction(room, HOST, { type: 'join', name: 'Lee' })).toBe(room)
})

test('acting on a name that is gone is refused', () => {
  const room = twoPlayers()
  expect(problemOf(room, 'phone-3', { type: 'share', player: 99 })).not.toBeNull()
  for (const type of ['remove', 'starter'] as const) expect(problemOf(room, HOST, { type, player: 99 })).not.toBeNull()
  expect(problemOf(room, HOST, { type: 'rename', player: 99, name: 'Lee' })).not.toBeNull()
})

const started = (...before: [key: string, action: Action][]) =>
  play(
    ['phone-1', { type: 'join', name: 'Maya' }],
    ['phone-2', { type: 'join', name: 'Rob' }],
    [HOST, { type: 'add', name: 'Lee' }],
    ...before,
    [HOST, { type: 'start' }],
  )

const move = (room: RoomState, move: Move, key = HOST) =>
  applyAction(room, key, { type: 'move', after: room.game?.steps.length ?? 0, move })

function moveAll(room: RoomState, ...moves: Move[]): RoomState {
  return moves.reduce((before, next) => {
    const result = move(before, next)
    if ('problem' in result) throw new Error(result.problem)
    return result
  }, room)
}

const positionWithoutDailyDouble = (room: RoomState) => {
  const [double] = room.game!.dailyDoubles[0]
  return { category: double!.category === 0 ? 1 : 0, row: 1 }
}

test('a game starts with the names, the starter and the host’s choice from the lobby', () => {
  const room = started([HOST, { type: 'starter', player: 2 }], [HOST, { type: 'host-playing', isHostPlaying: true }])
  expect(hostView(room).game).toMatchObject({
    players: ['Maya', 'Rob', 'Lee'],
    isHostPlaying: true,
    state: { picker: 1, scores: [0, 0, 0], open: null },
  })
})

test('a game needs two names and starts only once', () => {
  expect(problemOf(play(['phone-1', { type: 'join', name: 'Maya' }]), HOST, { type: 'start' })).toContain('2')
  const room = started()
  expect(applyAction(room, HOST, { type: 'start' })).toBe(room)
})

test('the host picks from the games in the bank, but not during a game', () => {
  const chosen = applyAction(twoPlayers(), HOST, { type: 'choose-game', gameNumber: 4 }) as RoomState
  expect(hostView(chosen).gameNumber).toBe(4)
  expect(problemOf(chosen, HOST, { type: 'choose-game', gameNumber: 99 })).not.toBeNull()
  expect(problemOf(started(), HOST, { type: 'choose-game', gameNumber: 4 })).not.toBeNull()
})

test.each<[string, Action]>([
  ['adding', { type: 'add', name: 'Sam' }],
  ['renaming', { type: 'rename', player: 1, name: 'Sam' }],
  ['removing', { type: 'remove', player: 1 }],
  ['choosing the starter', { type: 'starter', player: 2 }],
])('%s is refused once the game has started', (_, action) => {
  expect(problemOf(started(), HOST, action)).not.toBeNull()
})

test('after the start a new name is refused and a name without a device can be taken', () => {
  const room = started()
  expect(problemOf(room, 'phone-3', { type: 'join', name: 'Sam' })).not.toBeNull()
  const joined = applyAction(room, 'phone-3', { type: 'share', player: idOf(room, 'Lee') }) as RoomState
  expect(viewFor(joined, 'phone-3', everyone)).toMatchObject({ role: 'player', you: idOf(room, 'Lee') })
})

test('after the start a second device gets a name only when the host lets it in', () => {
  const room = started()
  const maya = idOf(room, 'Maya')
  const asked = applyAction(room, 'phone-3', { type: 'share', player: maya }) as RoomState
  expect(viewFor(asked, 'phone-3', everyone)).toMatchObject({ role: 'visitor', request: { player: maya, isRefused: false } })
  expect(viewFor(asked, 'phone-3', everyone)).not.toHaveProperty('game')
  const [request] = hostView(asked).requests
  expect(request).toMatchObject({ player: maya })

  expect(problemOf(asked, 'phone-3', { type: 'admit', request: request!.id })).not.toBeNull()
  const admitted = applyAction(asked, HOST, { type: 'admit', request: request!.id }) as RoomState
  expect(viewFor(admitted, 'phone-3', everyone)).toMatchObject({ role: 'player', you: maya })
  expect(hostView(admitted).requests).toEqual([])
})

test('a refused device is told, and can ask again', () => {
  const room = started()
  const share: Action = { type: 'share', player: idOf(room, 'Maya') }
  const asked = applyAction(room, 'phone-3', share) as RoomState
  const refused = applyAction(asked, HOST, { type: 'refuse', request: hostView(asked).requests[0]!.id }) as RoomState
  expect(viewFor(refused, 'phone-3', everyone)).toMatchObject({ role: 'visitor', request: { isRefused: true } })
  expect(hostView(refused).requests).toEqual([])
  expect(hostView(applyAction(refused, 'phone-3', share) as RoomState).requests).toHaveLength(1)
})

test('the host isn’t asked about a device that has gone', () => {
  const room = started()
  const asked = applyAction(room, 'phone-3', { type: 'share', player: idOf(room, 'Maya') }) as RoomState
  expect(viewFor(asked, HOST, new Set([HOST, 'phone-1']))).toMatchObject({ requests: [] })
})

test.each<[string, Move]>([
  ['open a clue', { type: 'open', category: 0, row: 0 }],
  ['change a score', { type: 'correct', player: 0, score: 5000 }],
])('a player can’t %s, and the host can', (_, attempt) => {
  const room = started()
  for (const key of ['phone-1', 'phone-3']) expect(move(room, attempt, key)).toHaveProperty('problem')
  expect(move(room, attempt)).not.toHaveProperty('problem')
})

test('a player can’t mark, undo or end the game', () => {
  const opened = moveAll(started(), { type: 'open', ...positionWithoutDailyDouble(started()) })
  const after = opened.game!.steps.length
  expect(move(opened, { type: 'right', player: 0 }, 'phone-1')).toHaveProperty('problem')
  expect(problemOf(opened, 'phone-1', { type: 'undo', after })).not.toBeNull()
  expect(problemOf(opened, 'phone-1', { type: 'discard', after })).not.toBeNull()
  expect(problemOf(opened, 'phone-1', { type: 'host-playing', isHostPlaying: true })).not.toBeNull()
})

test('the host can’t break the rules', () => {
  const room = started()
  expect(move(room, { type: 'right', player: 0 })).toHaveProperty('problem')
  expect(move(room, { type: 'open', category: 6, row: 0 })).toHaveProperty('problem')
  expect(move(twoPlayers(), { type: 'open', category: 0, row: 0 })).toHaveProperty('problem')
  const opened = moveAll(room, { type: 'open', ...positionWithoutDailyDouble(room) })
  expect(move(opened, { type: 'right', player: 3 })).toHaveProperty('problem')
  expect(problemOf(opened, HOST, { type: 'host-playing', isHostPlaying: true })).not.toBeNull()
})

test('a second click sent before the first one arrived changes nothing', () => {
  const room = started()
  const opened = moveAll(room, { type: 'open', ...positionWithoutDailyDouble(room) })
  for (const type of ['undo', 'discard'] as const) expect(applyAction(opened, HOST, { type, after: 0 })).toBe(opened)
  expect(applyAction(opened, HOST, { type: 'move', after: 0, move: { type: 'nobody' } })).toBe(opened)
})

test('the server sets the clock and whether the host is playing, whatever the host’s page says', () => {
  const room = started([HOST, { type: 'host-playing', isHostPlaying: true }])
  const claimed = { type: 'open', ...positionWithoutDailyDouble(room), isHostPlaying: false } as Move
  const opened = moveAll(room, claimed, { type: 'countdown', startedAt: 5 } as Move)
  expect(hostView(opened).game!.state.open).toMatchObject({ isHostPlaying: true, endsAt: NOW + 10_000 })
})

test('ending a game returns everyone to the lobby with the same names', () => {
  const room = started([HOST, { type: 'starter', player: 2 }])
  const ended = applyAction(room, HOST, { type: 'discard', after: 0 }) as RoomState
  expect(hostView(ended)).toMatchObject({ hasStarted: false, game: null, starterId: 2 })
  expect(namesIn(ended, 'phone-1')).toEqual(['Maya', 'Rob', 'Lee'])
  expect(problemOf(ended, HOST, { type: 'add', name: 'Sam' })).toBeNull()
})
