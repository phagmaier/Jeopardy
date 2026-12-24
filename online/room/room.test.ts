import { expect, test } from 'vitest'
import type { Action } from './messages.ts'
import { type RoomState, applyAction, newRoom, viewFor } from './room.ts'

const HOST = 'host-key'
const everyone = new Set([HOST, 'phone-1', 'phone-2', 'phone-3'])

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
  expect(viewFor(room, HOST, everyone)).toMatchObject({ role: 'host', you: null })
  expect(viewFor(room, 'phone-1', everyone)).toMatchObject({ role: 'player', you: idOf(room, 'Maya') })
  expect(viewFor(room, 'phone-3', everyone)).toMatchObject({ role: 'visitor', you: null })
})

test('a device key and the game number stay out of the views that don’t need them', () => {
  const room = twoPlayers()
  expect(viewFor(room, HOST, everyone).gameNumber).toBe(3)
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
