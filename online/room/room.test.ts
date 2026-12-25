import { expect, test } from 'vitest'
import type { BankGame, Category, Clue } from '../../src/bank/format.ts'
import { DEFAULT_OPTIONS, type Move, READING_SECONDS } from '../../src/game/game.ts'
import { type Look, usualLooks } from '../../src/game/looks.ts'
import { type Action, parseClientMessage } from './messages.ts'
import {
  type HostRoomView, MAX_DEVICES, type PlayerRoomView, type RoomState, applyAction as applyActionIn, changeHost, newRoom, resumeRoom,
  viewFor as viewForViewer,
} from './room.ts'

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
const everyKey = { has: () => true } as unknown as Set<string>
const applyAction = (
  room: RoomState, key: string, action: Action, now = NOW, connectedKeys = everyKey, answerCountdownSeconds = 0,
) => applyActionIn(room, key, action, { now, gameNumbers: [3, 4], connectedKeys, answerCountdownSeconds })
const viewFor = (room: RoomState, key: string, connectedKeys: Set<string>, now = NOW) =>
  viewForViewer(room, { key, isBoard: false }, { bankGame: () => bank, connectedKeys, urlOf: file => file, now })
const hostView = (room: RoomState) => viewFor(room, HOST, everyone) as HostRoomView
const ownEntry = (room: RoomState, key: string) => (viewFor(room, key, everyone) as PlayerRoomView).finalEntry!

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

const looksIn = (room: RoomState, key: string) => viewFor(room, key, everyone).players.map(({ look }) => look)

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

test('devices sharing a name choose its look together, and every screen sees it', () => {
  const shared = applyAction(twoPlayers(), 'phone-3', { type: 'share', player: 1 }) as RoomState
  const withAvatar = applyAction(shared, 'phone-1', { type: 'choose-avatar', player: 1, avatar: 'cat' }) as RoomState
  const chosen = applyAction(withAvatar, 'phone-3', { type: 'choose-color', player: 1, color: 'lime' }) as RoomState
  for (const key of [HOST, 'phone-1', 'phone-2', 'phone-3', 'visitor']) {
    expect(looksIn(chosen, key)).toEqual([{ avatar: 'cat', color: 'lime' }, { avatar: 'winker', color: 'mint' }])
  }
})

test('a look stays with its name through renaming, leaving, rejoining and another name’s removal, and no two names share one', () => {
  const chosen = applyAction(twoPlayers(), 'phone-2', { type: 'choose-avatar', player: 2, avatar: 'robot' }) as RoomState
  const robsLook: Look = { avatar: 'robot', color: 'mint' }
  const steps: [string, Action][] = [
    [HOST, { type: 'rename', player: 2, name: 'Robert' }],
    ['phone-2', { type: 'leave' }],
    ['phone-3', { type: 'join', name: 'Robert' }],
    [HOST, { type: 'remove', player: 1 }],
    [HOST, { type: 'add', name: 'Lee' }],
  ]
  const room = steps.reduce((before, [key, action]) => applyAction(before, key, action) as RoomState, chosen)
  expect(looksIn(room, 'phone-3')).toEqual([robsLook, { avatar: 'winker', color: 'violet' }])
})

test('the host changes any name’s look, but a player can’t change another’s or take what another name has', () => {
  const room = twoPlayers()
  expect(problemOf(room, HOST, { type: 'choose-color', player: 2, color: 'brown' })).toBeNull()
  expect(problemOf(room, 'phone-1', { type: 'choose-color', player: 2, color: 'brown' })).not.toBeNull()
  expect(problemOf(room, 'phone-3', { type: 'choose-color', player: 1, color: 'brown' })).not.toBeNull()
  for (const key of [HOST, 'phone-1']) {
    expect(problemOf(room, key, { type: 'choose-color', player: 1, color: 'mint' })).not.toBeNull()
    expect(problemOf(room, key, { type: 'choose-avatar', player: 1, avatar: 'winker' })).not.toBeNull()
  }
})

test('a look the game doesn’t have is turned away with the message', () => {
  const choice: Action = { type: 'choose-avatar', player: 1, avatar: 'lion' }
  expect(parseClientMessage(JSON.stringify(choice))).toEqual(choice)
  expect(parseClientMessage(JSON.stringify({ ...choice, avatar: 'dragon' }))).toBeNull()
  expect(parseClientMessage(JSON.stringify({ ...choice, player: 'one' }))).toBeNull()
  expect(parseClientMessage(JSON.stringify({ type: 'choose-color', player: 1, color: '#ff0000' }))).toBeNull()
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
  applyAction(room, key, { type: 'move', after: room.revision, move })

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

test('the looks from the lobby last the whole game, a reconnect and the return to the lobby', () => {
  const room = started(['phone-1', { type: 'choose-avatar', player: 1, avatar: 'dog' }])
  const looks = looksIn(room, HOST)
  expect(looks[0]).toEqual({ avatar: 'dog', color: 'violet' })
  const resumed = resumeRoom(JSON.parse(JSON.stringify(room)), [3, 4])
  expect(viewFor(resumed, 'phone-1', everyone)).toMatchObject({ game: { looks } })
  expect(problemOf(resumed, 'phone-1', { type: 'choose-color', player: 1, color: 'red' })).not.toBeNull()
  expect(problemOf(resumed, HOST, { type: 'choose-color', player: 1, color: 'red' })).not.toBeNull()
  expect(looksIn(applyAction(resumed, HOST, { type: 'discard', after: resumed.revision }) as RoomState, HOST)).toEqual(looks)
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

test('only the host chooses the rules, before the game starts, and a returning phone gets their timer', () => {
  const chooseFamily: Action = { type: 'choose-rules', rules: 'family' }
  expect(parseClientMessage(JSON.stringify(chooseFamily))).toEqual(chooseFamily)
  expect(parseClientMessage(JSON.stringify({ type: 'choose-rules', rules: 'house' }))).toBeNull()
  expect(problemOf(twoPlayers(), 'phone-1', chooseFamily)).not.toBeNull()
  expect(problemOf(started(), HOST, chooseFamily)).not.toBeNull()

  const room = started([HOST, chooseFamily])
  expect(hostView(room)).toMatchObject({ rules: 'family' })
  const missed = moveAll(room, { type: 'open', ...positionWithoutDailyDouble(room) }, { type: 'wrong', player: 0 })
  const returned = viewFor(resumeRoom(JSON.parse(JSON.stringify(missed)), [3, 4]), 'phone-1', everyone)
  expect(returned).toMatchObject({ game: { state: { scores: [0, 0, 0], open: { seconds: 15, endsAt: NOW + 15_000 } } } })
  expect(hostView(applyAction(missed, HOST, { type: 'discard', after: missed.revision }) as RoomState).rules).toBe('family')
})

test.each<[string, Action]>([
  ['adding', { type: 'add', name: 'Sam' }],
  ['renaming', { type: 'rename', player: 1, name: 'Sam' }],
  ['removing', { type: 'remove', player: 1 }],
  ['choosing the starter', { type: 'starter', player: 2 }],
])('%s is refused once the game has started', (_, action) => {
  expect(problemOf(started(), HOST, action)).not.toBeNull()
})

test('a room saved with choices this version doesn’t know returns to a lobby whose next game lasts', () => {
  const saveUnknown = (room: RoomState): RoomState =>
    JSON.parse(JSON.stringify(room, (key, value) => (key === 'rules' ? 'house' : key === 'length' ? 'epic' : value)))
  const playing = started([HOST, { type: 'host-playing', isHostPlaying: true }])
  const lobby = resumeRoom(saveUnknown(playing), [3, 4])
  expect(hostView(lobby)).toMatchObject({ hasStarted: false, hasLostGame: true, isHostPlaying: true, rules: 'classic', length: 'full' })
  const restarted = applyAction(lobby, HOST, { type: 'start' }) as RoomState
  expect(hostView(resumeRoom(restarted, [3, 4]))).toMatchObject({ hasStarted: true, hasLostGame: false })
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
  const after = opened.revision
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

const place = (room: RoomState) => positionWithoutDailyDouble(room)
const AFTER_DELAY = NOW + READING_SECONDS * 1000
const buzzFrom = (room: RoomState, key: string, now = AFTER_DELAY) =>
  applyAction(room, key, { type: 'buzz', ...place(room) }, now) as RoomState

const readyToBuzz = (...before: [key: string, action: Action][]) => {
  const room = started(...before)
  return moveAll(room, { type: 'open', ...place(room) })
}

const openClueIn = (room: RoomState) => hostView(room).game!.state.open!

test('the first device to reach the server gets the clue, and the loser hears no complaint', () => {
  const room = buzzFrom(readyToBuzz(), 'phone-2')
  expect(openClueIn(room).buzzed).toBe(1)
  expect(buzzFrom(room, 'phone-1')).toBe(room)
})

test('two devices sharing a name count as one', () => {
  const shared: [string, Action] = ['phone-3', { type: 'share', player: 1 }]
  const missed = moveAll(buzzFrom(readyToBuzz(shared), 'phone-1'), { type: 'wrong', player: 0 })
  expect(buzzFrom(missed, 'phone-3')).toBe(missed)
  expect(openClueIn(buzzFrom(missed, 'phone-2')).buzzed).toBe(1)

  const locking = buzzFrom(readyToBuzz(shared, [HOST, { type: 'host-playing', isHostPlaying: true }]), 'phone-3')
  expect(buzzFrom(locking, 'phone-1')).toBe(locking)
  expect(openClueIn(locking).locked).toEqual([0])
})

test('a buzz counts as soon as the clue opens, or three seconds later when the host is playing', () => {
  expect(openClueIn(buzzFrom(readyToBuzz(), 'phone-1', NOW)).buzzed).toBe(0)
  const waiting = readyToBuzz([HOST, { type: 'host-playing', isHostPlaying: true }])
  expect(buzzFrom(waiting, 'phone-1', AFTER_DELAY - 1)).toBe(waiting)
  expect(openClueIn(buzzFrom(waiting, 'phone-1', AFTER_DELAY)).locked).toEqual([0])
})

test('with reading time on, a press before the buzzers open does nothing and costs nothing', () => {
  const readingTime: [string, Action] = [HOST, { type: 'reading-time', hasReadingTime: true }]
  const reading = readyToBuzz(readingTime)
  expect(openClueIn(reading)).toMatchObject({ isHostPlaying: false, buzzersOpenAt: AFTER_DELAY, endsAt: AFTER_DELAY + 10_000 })
  expect(buzzFrom(reading, 'phone-1', AFTER_DELAY - 1)).toBe(reading)
  expect(openClueIn(buzzFrom(reading, 'phone-1', AFTER_DELAY)).buzzed).toBe(0)
})

test('the host can change reading time in the lobby and between clues, and nobody else can', () => {
  const change: Action = { type: 'reading-time', hasReadingTime: true }
  expect(parseClientMessage(JSON.stringify(change))).toEqual(change)
  const lobby = twoPlayers()
  expect(problemOf(lobby, 'phone-1', change)).not.toBeNull()
  expect(hostView(applyAction(lobby, HOST, change) as RoomState).hasReadingTime).toBe(true)
  const changed = applyAction(started(), HOST, change) as RoomState
  expect(hostView(changed)).toMatchObject({ hasReadingTime: true, game: { hasReadingTime: true } })
  expect(problemOf(readyToBuzz(), HOST, change)).not.toBeNull()
})

test('a buzz does nothing between clues, from a device without a name, from the host, or for another clue', () => {
  const room = started()
  const ready = readyToBuzz()
  for (const key of ['phone-3', HOST]) expect(buzzFrom(ready, key)).toBe(ready)
  expect(applyAction(ready, 'phone-1', { type: 'buzz', category: place(ready).category, row: 4 })).toBe(ready)
  expect(buzzFrom(room, 'phone-1')).toBe(room)
})

test('marking a name by hand still counts when a buzz lands just before it, and the buzz stands', () => {
  const ready = readyToBuzz()
  const markLee: Action = { type: 'move', after: ready.revision, move: { type: 'wrong', player: 2 } }
  const result = applyAction(buzzFrom(ready, 'phone-1'), HOST, markLee) as RoomState
  expect(result.game!.steps).toHaveLength(ready.game!.steps.length + 2)
  expect(openClueIn(result).buzzed).toBe(0)
})

test('the answer stays hidden when a buzz lands just before the host shows it', () => {
  const ready = readyToBuzz()
  const buzzed = buzzFrom(ready, 'phone-1')
  expect(applyAction(buzzed, HOST, { type: 'move', after: ready.revision, move: { type: 'nobody' } })).toBe(buzzed)
  expect(move(buzzed, { type: 'nobody' })).not.toHaveProperty('problem')

  const locking = readyToBuzz([HOST, { type: 'host-playing', isHostPlaying: true }])
  const locked = buzzFrom(locking, 'phone-1')
  expect(applyAction(locked, HOST, { type: 'move', after: locking.revision, move: { type: 'show' } })).toBe(locked)
})

test('locking in a name whose own buzz has just landed changes nothing and isn’t a problem', () => {
  const ready = readyToBuzz([HOST, { type: 'host-playing', isHostPlaying: true }])
  const locked = buzzFrom(ready, 'phone-1')
  expect(applyAction(locked, HOST, { type: 'move', after: ready.revision, move: { type: 'lock', player: 0 } })).toBe(locked)
})

test('locking in another name by hand puts it after a buzz that landed first', () => {
  const ready = readyToBuzz([HOST, { type: 'host-playing', isHostPlaying: true }])
  const lockLee: Action = { type: 'move', after: ready.revision, move: { type: 'lock', player: 2 } }
  expect(openClueIn(applyAction(buzzFrom(ready, 'phone-1'), HOST, lockLee) as RoomState).locked).toEqual([0, 2])
})

test('moving on to the next speaker still counts when a buzz lands just before it, and passes nobody over', () => {
  const locking = readyToBuzz(['phone-3', { type: 'share', player: 3 }], [HOST, { type: 'host-playing', isHostPlaying: true }])
  const waiting = buzzFrom(buzzFrom(locking, 'phone-1'), 'phone-2')
  const moveOn: Action = { type: 'move', after: waiting.revision, move: { type: 'next-speaker' } }
  const moved = applyAction(buzzFrom(waiting, 'phone-3'), HOST, moveOn) as RoomState
  expect(openClueIn(moved)).toMatchObject({ locked: [0, 1, 2], turnsTaken: 1 })
  expect(applyAction(moved, HOST, moveOn)).toBe(moved)

  const undone = applyAction(moved, HOST, { type: 'undo', after: moved.revision }) as RoomState
  expect(openClueIn(undone)).toMatchObject({ locked: [0, 1, 2], turnsTaken: 0 })
  expect(openClueIn(resumeRoom(JSON.parse(JSON.stringify(moved)), [3, 4]))).toMatchObject({ locked: [0, 1, 2], turnsTaken: 1 })
  expect(problemOf(moved, 'phone-2', { ...moveOn, after: moved.revision })).not.toBeNull()
})

test('undoing a turn keeps a buzz that landed just before the undo', () => {
  const locking = readyToBuzz(['phone-3', { type: 'share', player: 3 }], [HOST, { type: 'host-playing', isHostPlaying: true }])
  const moved = moveAll(buzzFrom(buzzFrom(locking, 'phone-1'), 'phone-2'), { type: 'next-speaker' })
  const undone = applyAction(buzzFrom(moved, 'phone-3'), HOST, { type: 'undo', after: moved.revision }) as RoomState
  expect(openClueIn(undone)).toMatchObject({ locked: [0, 1, 2], turnsTaken: 0 })
})

test('a second click on Undo never removes a buzz the host hasn’t seen', () => {
  const marked = moveAll(readyToBuzz(), { type: 'wrong', player: 2 })
  const undo: Action = { type: 'undo', after: marked.revision }
  const kept = applyAction(buzzFrom(marked, 'phone-1'), HOST, undo) as RoomState
  expect(openClueIn(kept)).toMatchObject({ buzzed: 0, missed: [] })
  expect(applyAction(kept, HOST, undo)).toBe(kept)

  const buzzed = buzzFrom(readyToBuzz(), 'phone-1')
  const undoBuzz: Action = { type: 'undo', after: buzzed.revision }
  const rebuzzed = buzzFrom(applyAction(buzzed, HOST, undoBuzz) as RoomState, 'phone-2')
  expect(applyAction(rebuzzed, HOST, undoBuzz)).toBe(rebuzzed)
  expect(applyAction(rebuzzed, HOST, { type: 'move', after: buzzed.revision, move: { type: 'nobody' } })).toBe(rebuzzed)
})

test('a second click sent before the first one arrived is ignored even if a buzz follows the first', () => {
  const buzzed = buzzFrom(readyToBuzz(), 'phone-1')
  const after = buzzed.revision
  const missed = buzzFrom(moveAll(buzzed, { type: 'wrong', player: 0 }), 'phone-2')
  expect(applyAction(missed, HOST, { type: 'move', after, move: { type: 'right', player: 1 } })).toBe(missed)
  expect(applyAction(missed, HOST, { type: 'undo', after })).toBe(missed)
})

test('undo and ending the game still work when a buzz lands just before them', () => {
  const ready = readyToBuzz()
  const after = ready.revision
  const buzzed = buzzFrom(ready, 'phone-1')
  const undone = applyAction(buzzed, HOST, { type: 'undo', after }) as RoomState
  expect(hostView(undone).game!.state.open).toBeNull()
  expect(hostView(applyAction(buzzed, HOST, { type: 'discard', after }) as RoomState).game).toBeNull()
})

const MAYA = 0
const ROB = 1
const LEE = 2

const hostPlays: [string, Action] = [HOST, { type: 'host-playing', isHostPlaying: true }]
const pickFrom = (room: RoomState, key: string, position = place(room), connectedKeys = everyKey) =>
  applyAction(room, key, { type: 'pick', ...position }, NOW, connectedKeys) as RoomState

test('with the host playing, the name whose turn it is opens a clue from its own device', () => {
  const room = started(hostPlays)
  const picked = pickFrom(room, 'phone-1')
  expect(openClueIn(picked)).toMatchObject({ ...place(room), isHostPlaying: true, buzzersOpenAt: AFTER_DELAY })
  const closed = moveAll(buzzFrom(picked, 'phone-2'), { type: 'show' }, { type: 'right', player: ROB }, { type: 'close' })
  const next = { category: place(room).category, row: place(room).row + 1 }
  expect(pickFrom(closed, 'phone-1', next)).toBe(closed)
  expect(pickFrom(closed, 'phone-2', place(room))).toBe(closed)
  expect(openClueIn(pickFrom(closed, 'phone-2', next))).toMatchObject(next)
})

test('a pick does nothing out of turn, off the board, over an open clue, or while the host is away or only running the game', () => {
  const room = started(hostPlays)
  for (const key of ['phone-2', 'phone-3', HOST]) expect(pickFrom(room, key)).toBe(room)
  expect(pickFrom(room, 'phone-1', { category: 6, row: 0 })).toBe(room)
  expect(pickFrom(room, 'phone-1', place(room), new Set(['phone-1', 'phone-2']))).toBe(room)
  const picked = pickFrom(room, 'phone-1')
  expect(pickFrom(picked, 'phone-1', { category: 5, row: 0 })).toBe(picked)
  const hostOnlyRuns = started()
  expect(pickFrom(hostOnlyRuns, 'phone-1')).toBe(hostOnlyRuns)
})

test('when the picker and the host open a clue together, the first to arrive counts, and undo takes it back', () => {
  const room = started(hostPlays)
  const picked = pickFrom(room, 'phone-1')
  expect(applyAction(picked, HOST, { type: 'move', after: room.revision, move: { type: 'open', category: 5, row: 0 } })).toBe(picked)
  const undone = applyAction(picked, HOST, { type: 'undo', after: picked.revision }) as RoomState
  expect(hostView(undone).game!.state.open).toBeNull()
})

test('during the countdown no screen has the answer, and the host can’t mark until it ends', () => {
  const locked = buzzFrom(readyToBuzz(hostPlays), 'phone-1')
  const show: Action = { type: 'move', after: locked.revision, move: { type: 'show' } }
  const shown = applyAction(locked, HOST, show, AFTER_DELAY, everyKey, 3) as RoomState
  const answerAt = AFTER_DELAY + 3000
  const mark: Action = { type: 'move', after: shown.revision, move: { type: 'right', player: MAYA } }
  expect(applyAction(shown, HOST, mark, answerAt - 1)).toHaveProperty('problem')
  expect(applyAction(shown, HOST, mark, answerAt)).not.toHaveProperty('problem')
  for (const key of [HOST, 'phone-1']) {
    expect(JSON.stringify(viewFor(shown, key, everyone, answerAt - 1))).not.toContain('"Answer ')
    expect(JSON.stringify(viewFor(shown, key, everyone, answerAt))).toContain('"Answer ')
  }
})

const dailyDoubleFor = (room: RoomState) => room.game!.dailyDoubles[0][0]!
const pickedDailyDouble = () => {
  const room = started()
  return moveAll(room, { type: 'open', ...dailyDoubleFor(room) })
}
const betFrom = (room: RoomState, key: string, amount: number, position = dailyDoubleFor(room)) =>
  applyAction(room, key, { type: 'daily-double-bet', ...position, amount }) as RoomState

test('the picker’s own bet opens the Daily Double on every screen', () => {
  const room = betFrom(pickedDailyDouble(), 'phone-1', 700)
  for (const key of [HOST, 'phone-1', 'phone-2']) {
    expect(viewFor(room, key, everyone)).toMatchObject({
      game: { state: { open: { dailyDouble: { player: MAYA, bet: 700 }, endsAt: NOW + 10_000 } }, clue: { content: { picture: null } } },
    })
  }
})

test('a Daily Double bet from another name, outside the limits, for another clue or before one is picked does nothing', () => {
  const picked = pickedDailyDouble()
  for (const key of ['phone-2', 'phone-3', HOST]) expect(betFrom(picked, key, 700)).toBe(picked)
  for (const amount of [4, 5.5, 1001, NaN]) expect(betFrom(picked, 'phone-1', amount)).toBe(picked)
  expect(betFrom(picked, 'phone-1', 700, place(picked))).toBe(picked)
  expect(betFrom(started(), 'phone-1', 700, dailyDoubleFor(picked))).toMatchObject({ game: { steps: [] } })
})

test('when the picker and the host both enter a Daily Double bet, the first to arrive counts', () => {
  const picked = pickedDailyDouble()
  const hostBet: Action = { type: 'move', after: picked.revision, move: { type: 'bet', amount: 50 } }
  const byPicker = betFrom(picked, 'phone-1', 700)
  expect(applyAction(byPicker, HOST, hostBet)).toBe(byPicker)
  const byHost = applyAction(picked, HOST, hostBet) as RoomState
  expect(betFrom(byHost, 'phone-1', 700)).toBe(byHost)
  expect(openClueIn(byHost).dailyDouble!.bet).toBe(50)
})

test('undo and ending the game still work when a Daily Double bet lands just before them', () => {
  const picked = pickedDailyDouble()
  const bet = betFrom(picked, 'phone-1', 700)
  expect(applyAction(bet, HOST, { type: 'undo', after: picked.revision })).toMatchObject({ game: { steps: [] } })
  expect(applyAction(bet, HOST, { type: 'discard', after: picked.revision })).toMatchObject({ game: null })
  const undone = applyAction(bet, HOST, { type: 'undo', after: bet.revision }) as RoomState
  expect(openClueIn(undone).dailyDouble!.bet).toBeNull()
  expect(openClueIn(betFrom(undone, 'phone-1', 5)).dailyDouble!.bet).toBe(5)
})

function finalWithScores(scores: number[], ...before: [key: string, action: Action][]): RoomState {
  let room = started(...before)
  const { dailyDoubles, length } = room.game!
  for (const doubles of length === 'short' ? dailyDoubles.slice(0, 1) : dailyDoubles) {
    for (let category = 0; category < 6; category++) {
      for (let row = 0; row < 5; row++) {
        const isDouble = doubles.some(double => double.category === category && double.row === row)
        const answered: Move[] = isDouble ? [{ type: 'bet', amount: 5 }, { type: 'wrong', player: MAYA }] : [{ type: 'nobody' }]
        room = moveAll(room, { type: 'open', category, row }, ...answered, { type: 'close' })
      }
    }
  }
  const current = hostView(room).game!.state.scores
  const changed = [LEE, ROB, MAYA].filter(player => scores[player] !== current[player])
  return moveAll(room, ...changed.map((player): Move => ({ type: 'correct', player, score: scores[player]! })))
}

const finalBet = (room: RoomState, key: string, amount: number) =>
  applyAction(room, key, { type: 'final-bet', amount }) as RoomState
const finalAnswer = (room: RoomState, key: string, text: string, { isDone = false, edit = 1, now = NOW } = {}) =>
  applyAction(room, key, { type: 'final-answer', text, isDone, edit }, now) as RoomState
const showEntry = (room: RoomState) => applyAction(room, HOST, { type: 'show-entry', after: room.revision })
const finalIn = (room: RoomState) => hostView(room).game!.state.final

test('a final clue is played with two names on devices and one on paper, and each bet and answer shows only on its turn', () => {
  const BET = 1234
  const ANSWER = 'Wrong guess'
  const seesEntry = (room: RoomState, key: string) => {
    const message = JSON.stringify(viewFor(room, key, everyone))
    return message.includes(String(BET)) || message.includes(ANSWER)
  }
  const others = [HOST, 'phone-2', 'phone-3']

  let room = finalBet(finalWithScores([3000, 1000, 2000]), 'phone-1', BET)
  expect(hostView(room).finalEntries).toMatchObject([{ hasBet: true }, { hasBet: false }, { hasBet: false }])
  room = moveAll(finalBet(room, 'phone-2', 900), { type: 'final' })
  room = finalAnswer(room, 'phone-1', 'Wrong gue')
  room = finalAnswer(room, 'phone-1', ` ${ANSWER} `, { isDone: true })
  room = finalAnswer(room, 'phone-2', 'Answer fin')
  expect(hostView(room).finalEntries).toMatchObject([{ isAnswerDone: true }, { isAnswerDone: false }, { isAnswerDone: false }])
  expect(ownEntry(room, 'phone-1')).toMatchObject({ bet: BET, isAnswerDone: true })
  room = moveAll(room, { type: 'show' })

  expect(finalIn(room)).toEqual({ phase: 'marking', order: [ROB, LEE, MAYA], bet: null, isHostPlaying: false })
  expect(hostView(room).game!.writtenAnswer).toBeNull()
  room = showEntry(room) as RoomState
  for (const key of [HOST, 'phone-1', 'phone-2']) {
    expect(viewFor(room, key, everyone)).toMatchObject({ game: { writtenAnswer: 'Answer fin', state: { final: { bet: 900 } } } })
  }
  room = moveAll(room, { type: 'right', player: ROB }, { type: 'bet', amount: 500 })
  expect(hostView(room).game!.writtenAnswer).toBeNull()
  room = moveAll(room, { type: 'wrong', player: LEE })
  for (const key of others) expect(seesEntry(room, key)).toBe(false)

  room = showEntry(room) as RoomState
  for (const key of [HOST, 'phone-2']) expect(seesEntry(room, key)).toBe(true)
  expect(hostView(room).game!.writtenAnswer).toBe(ANSWER)
  room = moveAll(room, { type: 'wrong', player: MAYA })
  expect(hostView(room).game!.state).toMatchObject({ scores: [1766, 1900, 1500], final: { phase: 'result', winners: [ROB] } })
})

test('a final bet can change until the clue opens, and one that arrives later doesn’t count', () => {
  const category = finalWithScores([3000, 1000, 0])
  const changed = finalBet(finalBet(category, 'phone-1', 100), 'phone-1', 0)
  expect(ownEntry(changed, 'phone-1').bet).toBe(0)
  const writing = moveAll(changed, { type: 'final' })
  for (const key of ['phone-1', 'phone-2']) expect(finalBet(writing, key, 500)).toBe(writing)
})

test('a final bet outside the limits, or from a name that isn’t in the final, does nothing', () => {
  const category = finalWithScores([3000, 1000, 0])
  for (const amount of [-1, 1.5, 3001, NaN]) expect(finalBet(category, 'phone-1', amount)).toBe(category)
  const joined = applyAction(category, 'phone-3', { type: 'share', player: idOf(category, 'Lee') }) as RoomState
  expect(finalBet(joined, 'phone-3', 0)).toBe(joined)
  expect(finalBet(category, HOST, 0)).toBe(category)
  const opened = moveAll(category, { type: 'final' })
  expect(finalAnswer(opened, HOST, 'Nope')).toBe(opened)
})

test('with Family rules a phone below zero bets in the final, up to $1,000 or its score', () => {
  const category = finalWithScores([-400, 0, 3000], [HOST, { type: 'choose-rules', rules: 'family' }])
  for (const amount of [-1, 1001]) expect(finalBet(category, 'phone-1', amount)).toBe(category)
  expect(ownEntry(finalBet(category, 'phone-2', 0), 'phone-2').bet).toBe(0)
  const raised = finalBet(moveAll(category, { type: 'correct', player: MAYA, score: 1200 }), 'phone-1', 1200)
  expect(ownEntry(raised, 'phone-1').bet).toBe(1200)
  const lowered = moveAll(raised, { type: 'correct', player: MAYA, score: -400 })
  expect(ownEntry(lowered, 'phone-1').bet).toBeNull()
  const bet = finalBet(lowered, 'phone-1', 1000)
  const marked = moveAll(showEntry(moveAll(bet, { type: 'final' }, { type: 'show' })) as RoomState, { type: 'wrong', player: MAYA })
  expect(hostView(marked).game!.state).toMatchObject({ scores: [-1400, 0, 3000], final: { phase: 'marking', order: [ROB, LEE] } })
})

test('a one-board room goes to the final after its only board, and a returning phone can still bet', () => {
  const chooseShort: Action = { type: 'choose-length', length: 'short' }
  expect(parseClientMessage(JSON.stringify(chooseShort))).toEqual(chooseShort)
  expect(parseClientMessage(JSON.stringify({ type: 'choose-length', length: 3 }))).toBeNull()
  expect(problemOf(twoPlayers(), 'phone-1', chooseShort)).not.toBeNull()
  expect(problemOf(started(), HOST, chooseShort)).not.toBeNull()

  const category = finalWithScores([3000, 0, 0], [HOST, chooseShort])
  expect(hostView(category)).toMatchObject({ length: 'short', game: { state: { board: 0, final: { phase: 'category', order: [MAYA] } } } })
  const resumed = resumeRoom(JSON.parse(JSON.stringify(category)), [3, 4])
  expect(viewFor(resumed, 'phone-1', everyone)).toMatchObject({ game: { state: { final: { phase: 'category' } } } })
  expect(ownEntry(finalBet(resumed, 'phone-1', 3000), 'phone-1').bet).toBe(3000)
})

test('a final bet stops counting when a score correction leaves it too high', () => {
  const room = moveAll(finalBet(finalWithScores([3000, 1000, 0]), 'phone-1', 2000), { type: 'correct', player: MAYA, score: 1500 })
  expect(hostView(room).finalEntries[MAYA]).toMatchObject({ hasBet: false })
  expect(ownEntry(room, 'phone-1').bet).toBeNull()
  const marking = moveAll(room, { type: 'final' }, { type: 'show' }, { type: 'bet', amount: 0 }, { type: 'right', player: ROB })
  expect(showEntry(marking)).toHaveProperty('problem')
})

test('an answer is kept as typed when time runs out, and later typing is ignored', () => {
  const writing = moveAll(finalWithScores([3000, 1000, 0]), { type: 'final' })
  const endsAt = NOW + 30_000
  const typed = finalAnswer(writing, 'phone-1', 'Pari', { now: endsAt - 1 })
  const inFlight = finalAnswer(typed, 'phone-1', 'Paris', { now: endsAt + 500 })
  expect(ownEntry(inFlight, 'phone-1').answer).toBe('Paris')
  expect(finalAnswer(inFlight, 'phone-1', 'London', { now: endsAt + 5000 })).toBe(inFlight)
  const shown = moveAll(inFlight, { type: 'show' })
  expect(finalAnswer(shown, 'phone-1', 'London')).toBe(shown)
  expect(finalAnswer(writing, 'phone-1', 'x'.repeat(61))).toBe(writing)
})

test('devices sharing a name share its answer, and each can tell whether its own latest change arrived', () => {
  const category = finalWithScores([3000, 0, 0])
  const [request, admit] = [{ type: 'share', player: idOf(category, 'Maya') }, 'admit'] as const
  const asked = applyAction(category, 'phone-3', request) as RoomState
  const shared = applyAction(asked, HOST, { type: admit, request: hostView(asked).requests[0]!.id }) as RoomState
  const first = finalAnswer(moveAll(shared, { type: 'final' }), 'phone-1', 'Pari', { edit: 11 })
  const second = finalAnswer(first, 'phone-3', 'Paris', { edit: 22, isDone: true })
  for (const key of ['phone-1', 'phone-3']) {
    expect(ownEntry(first, key)).toMatchObject({ answer: 'Pari', answerEdit: 11 })
    expect(ownEntry(second, key)).toMatchObject({ answer: 'Paris', isAnswerDone: true, answerEdit: 22 })
  }
})

test('a name that typed an answer without betting has its bet entered by the host, and then its answer shows', () => {
  const writing = moveAll(finalWithScores([3000, 0, 0]), { type: 'final' })
  const marking = moveAll(finalAnswer(writing, 'phone-1', 'Paris'), { type: 'show' })
  expect(showEntry(marking)).toHaveProperty('problem')
  expect(hostView(marking).game!.writtenAnswer).toBeNull()
  expect(hostView(moveAll(marking, { type: 'bet', amount: 10 })).game!.writtenAnswer).toBe('Paris')
})

test('typing in the final never makes the host’s next click look out of date', () => {
  const writing = moveAll(finalWithScores([3000, 1000, 0]), { type: 'final' })
  const typed = finalAnswer(writing, 'phone-1', 'Paris')
  expect(applyAction(typed, HOST, { type: 'move', after: writing.revision, move: { type: 'show' } })).toMatchObject({
    revision: writing.revision + 1,
  })
})

test('only the host can show a bet and answer, and a new game starts without the last one’s', () => {
  const marking = moveAll(finalBet(finalWithScores([3000, 0, 0]), 'phone-1', 100), { type: 'final' }, { type: 'show' })
  expect(problemOf(marking, 'phone-1', { type: 'show-entry', after: marking.revision })).not.toBeNull()
  const ended = applyAction(marking, HOST, { type: 'discard', after: marking.revision }) as RoomState
  const restarted = applyAction(ended, HOST, { type: 'start' }) as RoomState
  expect(ownEntry(restarted, 'phone-1')).toEqual({ bet: null, answer: '', isAnswerDone: false, answerEdit: null })
})

test('the server sets the clock and whether the host is playing, whatever the host’s page says', () => {
  const room = started([HOST, { type: 'host-playing', isHostPlaying: true }])
  const claimed = { type: 'open', ...positionWithoutDailyDouble(room), isHostPlaying: false, openedAt: 5 } as Move
  const opened = moveAll(room, claimed)
  expect(hostView(opened).game!.state.open).toMatchObject({ isHostPlaying: true, buzzersOpenAt: AFTER_DELAY, endsAt: AFTER_DELAY + 10_000 })
})

test('ending a game returns everyone to the lobby with the same names', () => {
  const room = started([HOST, { type: 'starter', player: 2 }])
  const ended = applyAction(room, HOST, { type: 'discard', after: 0 }) as RoomState
  expect(hostView(ended)).toMatchObject({ hasStarted: false, game: null, starterId: 2 })
  expect(namesIn(ended, 'phone-1')).toEqual(['Maya', 'Rob', 'Lee'])
  expect(problemOf(ended, HOST, { type: 'add', name: 'Sam' })).toBeNull()
})

test('taking over as host moves control to the new device and leaves the game as it was', () => {
  const buzzed = buzzFrom(readyToBuzz(), 'phone-2')
  const taken = changeHost(buzzed, 'phone-3')
  expect(viewFor(taken, 'phone-3', everyone)).toEqual(viewFor(buzzed, HOST, everyone))
  expect(viewFor(taken, HOST, everyone).role).toBe('visitor')
  expect(move(taken, { type: 'right', player: ROB })).toHaveProperty('problem')
  expect(move(taken, { type: 'right', player: ROB }, 'phone-3')).not.toHaveProperty('problem')
  expect(changeHost(taken, 'phone-3')).toBe(taken)
})

test('every screen knows whether the host is connected', () => {
  const room = started()
  for (const key of ['phone-1', 'phone-3']) {
    expect(viewFor(room, key, everyone).isHostConnected).toBe(true)
    expect(viewFor(room, key, new Set(['phone-1', 'phone-3'])).isHostConnected).toBe(false)
  }
})

test('a game this version can’t read sends everyone back to the lobby with their names, and tells the host', () => {
  const room = started()
  const broken = { ...room, game: { ...room.game!, steps: [{ type: 'close' } as const] } }
  const resumed = resumeRoom(broken, [3, 4])
  expect(hostView(resumed)).toMatchObject({ hasStarted: false, game: null, gameNumber: 3, hasLostGame: true })
  expect(viewFor(resumed, 'phone-1', everyone)).toMatchObject({ role: 'player', game: null })
  expect(namesIn(resumed, 'phone-1')).toEqual(['Maya', 'Rob', 'Lee'])
  expect(hostView(applyAction(resumed, HOST, { type: 'start' }) as RoomState)).toMatchObject({ hasStarted: true, hasLostGame: false })
})

test('a readable game resumes unchanged, and a room whose game left the bank falls back to one that exists', () => {
  const room = started()
  expect(resumeRoom(room, [3, 4])).toEqual(room)
  expect(resumeRoom(room, [4, 5])).toMatchObject({ gameNumber: 4, game: null, hasLostGame: true })
  expect(resumeRoom(twoPlayers(), [4, 5])).toMatchObject({ gameNumber: 4, hasLostGame: false })
})

test('a room saved before the game options existed resumes with the original rules', () => {
  const room = started()
  const withoutOptions = <Saved,>(saved: Saved): Saved =>
    JSON.parse(JSON.stringify(saved, (key, value) => (['hasReadingTime', 'rules', 'length'].includes(key) ? undefined : value)))
  const older = withoutOptions(room)
  expect(older.game).not.toHaveProperty('rules')
  const resumed = resumeRoom(older, [3, 4])
  expect(resumed).toEqual(room)
  expect(resumed.game).toMatchObject(DEFAULT_OPTIONS)
})

test('a room saved before looks existed, or with one this version doesn’t know, shows the usual faces', () => {
  const room = started()
  const older: RoomState = JSON.parse(JSON.stringify(room, (key, value) => (['look', 'looks'].includes(key) ? undefined : value)))
  const unknown = JSON.parse(JSON.stringify(room).replaceAll('"winker"', '"dragon"'))
  for (const saved of [older, unknown]) {
    const resumed = resumeRoom(saved, [3, 4])
    expect(hostView(resumed).hasLostGame).toBe(false)
    expect(looksIn(resumed, HOST)).toEqual(usualLooks(3))
    expect(hostView(resumed).game?.looks).toEqual(usualLooks(3))
  }
})

test('a room stops storing devices at its limit, forgets refused ones first, and still serves the ones it has', () => {
  const room = started()
  const share: Action = { type: 'share', player: idOf(room, 'Maya') }
  const ask = (before: RoomState, count: number, prefix: string) =>
    Array.from({ length: count }, (_, index) => `${prefix}-${index}`)
      .reduce((asked, key) => applyAction(asked, key, share) as RoomState, before)
  const full = ask(room, MAX_DEVICES - 2, 'stranger')
  expect(problemOf(full, 'late', share)).toContain('Too many')
  expect(problemOf(full, 'late', { type: 'share', player: idOf(room, 'Lee') })).toContain('Too many')
  expect(problemOf(full, 'stranger-0', share)).toBeNull()

  const refused = applyAction(full, HOST, { type: 'refuse', request: full.requests[0]!.id }) as RoomState
  const joined = applyAction(refused, 'late', share) as RoomState
  expect(joined.requests).toHaveLength(MAX_DEVICES - 2)
  expect(viewFor(joined, 'late', everyone)).toMatchObject({ request: { isRefused: false } })

  const afterStrangersLeft = applyAction(full, 'late', share, NOW, new Set([HOST, 'phone-1', 'late'])) as RoomState
  expect(afterStrangersLeft.requests).toMatchObject([{ key: 'late' }])
})

test('a picture’s credit reaches every screen with the answer, and no screen before it', () => {
  const picture = { file: 'a.jpg', description: 'A picture', author: 'Ann Photographer', license: 'CC BY 4.0', source: 'https://pictures.example/a' }
  const room = started()
  const { category, row } = place(room)
  const pictured = structuredClone(bank)
  pictured.boards[0][category]!.clues[row]!.picture = picture
  const pictureOn = (current: RoomState, key: string) => {
    const view = viewForViewer(current, { key, isBoard: false }, { bankGame: () => pictured, connectedKeys: everyone, urlOf: file => file, now: NOW })
    return (view as HostRoomView).game!.clue!.content!.picture
  }
  const opened = moveAll(room, { type: 'open', category, row })
  const shown = moveAll(opened, { type: 'nobody' })
  const { author, license, source } = picture
  for (const key of [HOST, 'phone-1']) {
    expect(pictureOn(opened, key)).toEqual({ url: 'a.jpg', description: 'A picture', credit: null })
    expect(pictureOn(shown, key)).toMatchObject({ credit: { author, license, source } })
  }
})
