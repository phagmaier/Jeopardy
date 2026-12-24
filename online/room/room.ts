import type { BankGame } from '../../src/bank/format.ts'
import {
  type CluePosition, type Game, MAX_PLAYERS, makeMove, revealsAnswer, setHostPlaying, stateOf, takeStep, undoSeenStep,
} from '../../src/game/game.ts'
import { MAX_NAME_LENGTH, comparableName, createGame } from '../../src/game/setup.ts'
import { type GameView, viewOf } from '../../src/game/view.ts'
import type { Action } from './messages.ts'

type RoomPlayer = { id: number; name: string; devices: string[] }
type DeviceRequest = { id: number; key: string; player: number; isRefused: boolean }

export type RoomState = {
  gameNumber: number
  hostKey: string
  players: RoomPlayer[]
  starterId: number | null
  isHostPlaying: boolean
  requests: DeviceRequest[]
  game: Game | null
  gameId: number
  revision: number
  hostRevision: number
  nextId: number
}

export type Viewer = { key: string; isBoard: boolean }

export type PlayerView = { id: number; name: string; devices: number; connected: number }

type SharedView = { players: PlayerView[]; hasStarted: boolean }

export type HostRoomView = SharedView & {
  role: 'host'
  gameNumber: number
  starterId: number | null
  isHostPlaying: boolean
  requests: { id: number; player: number }[]
  game: GameView | null
  revision: number
  hostRevision: number
}
export type PlayerRoomView = SharedView & { role: 'player'; you: number; game: GameView | null }
export type VisitorRoomView = SharedView & { role: 'visitor'; request: { player: number; isRefused: boolean } | null }
export type BoardRoomView = SharedView & { role: 'board'; game: GameView | null }
export type RoomView = HostRoomView | PlayerRoomView | VisitorRoomView | BoardRoomView

type Problem = { problem: string }

const NAME_GONE: Problem = { problem: 'That name is no longer in the game.' }
const NAMES_FIXED: Problem = { problem: 'The names are fixed once the game starts.' }
const HOST_ONLY: Problem = { problem: 'Only the host can do that.' }
const NOT_NOW: Problem = { problem: 'That can’t be done now.' }

export const newRoom = (hostKey: string, gameNumber: number): RoomState => ({
  gameNumber,
  hostKey,
  players: [],
  starterId: null,
  isHostPlaying: false,
  requests: [],
  game: null,
  gameId: 0,
  revision: 0,
  hostRevision: 0,
  nextId: 1,
})

const playerWith = (room: RoomState, key: string) => room.players.find(player => player.devices.includes(key))

const sameName = <Player extends { name: string }>(players: Player[], name: string) =>
  players.find(player => comparableName(player.name) === comparableName(name.trim()))

export function nameProblem(others: { name: string }[], name: string): string | null {
  const taken = sameName(others, name)
  if (taken) return `${taken.name} is already in the game.`
  if (name.trim() === '') return 'Enter a name.'
  if (name.trim().length > MAX_NAME_LENGTH) return `A name can have up to ${MAX_NAME_LENGTH} characters.`
  return others.length >= MAX_PLAYERS ? `This game already has ${MAX_PLAYERS} names.` : null
}

const withPlayers = (room: RoomState, players: RoomPlayer[]): RoomState => ({
  ...room,
  players,
  starterId: players.some(({ id }) => id === room.starterId) ? room.starterId : players[0]?.id ?? null,
})

const changePlayer = (room: RoomState, id: number, changes: Partial<RoomPlayer>) =>
  withPlayers(room, room.players.map(player => (player.id === id ? { ...player, ...changes } : player)))

const addPlayer = (room: RoomState, name: string, devices: string[]) => {
  const player = { id: room.nextId, name: name.trim(), devices }
  return withPlayers({ ...room, nextId: room.nextId + 1 }, [...room.players, player])
}

const requestFrom = (room: RoomState, key: string) => room.requests.find(request => request.key === key)

const withoutRequest = (room: RoomState, key: string): RoomState =>
  requestFrom(room, key) ? { ...room, requests: room.requests.filter(request => request.key !== key) } : room

const shareName = (room: RoomState, { id, devices }: RoomPlayer, key: string) =>
  changePlayer(withoutRequest(room, key), id, { devices: [...devices, key] })

function askToShare(room: RoomState, player: number, key: string): RoomState {
  const earlier = requestFrom(room, key)
  if (earlier?.player === player && !earlier.isRefused) return room
  const request = { id: room.nextId, key, player, isRefused: false }
  return { ...room, nextId: room.nextId + 1, requests: [...withoutRequest(room, key).requests, request] }
}

function join(room: RoomState, key: string, name: string): RoomState | Problem {
  const taken = sameName(room.players, name)
  if (taken?.devices.length) return { problem: `${taken.name} is already here. Choose ${taken.name} below to share that name.` }
  if (taken) return shareName(room, taken, key)
  if (room.game) return { problem: 'The game has started. Choose one of its names.' }
  const problem = nameProblem(room.players, name)
  return problem ? { problem } : addPlayer(room, name, [key])
}

function rename(room: RoomState, renamed: RoomPlayer, name: string): RoomState | Problem {
  const problem = nameProblem(room.players.filter(player => player !== renamed), name)
  return problem ? { problem } : changePlayer(room, renamed.id, { name: name.trim() })
}

function buzz(room: RoomState, player: RoomPlayer, { category, row }: CluePosition): RoomState {
  const { game, players } = room
  const open = game && stateOf(game).open
  if (!open || open.category !== category || open.row !== row) return room
  const buzzed = takeStep(game, { type: 'buzz', player: players.indexOf(player) })
  return buzzed === game ? room : { ...room, game: buzzed, revision: room.revision + 1 }
}

function applyGuestAction(room: RoomState, key: string, action: Action): RoomState | Problem {
  const current = playerWith(room, key)
  switch (action.type) {
    case 'join':
      return current ? room : join(room, key, action.name)
    case 'share': {
      if (current) return room
      const chosen = room.players.find(({ id }) => id === action.player)
      if (!chosen) return NAME_GONE
      return room.game && chosen.devices.length ? askToShare(room, chosen.id, key) : shareName(room, chosen, key)
    }
    case 'leave':
      if (!current) return withoutRequest(room, key)
      return changePlayer(room, current.id, { devices: current.devices.filter(device => device !== key) })
    case 'buzz':
      return current ? buzz(room, current, action) : room
    default:
      return HOST_ONLY
  }
}

function start(room: RoomState): RoomState | Problem {
  const { players, starterId, gameNumber, isHostPlaying, nextId } = room
  const starter = players.findIndex(({ id }) => id === starterId)
  const result = createGame(players.map(({ name }) => name), starter, gameNumber, isHostPlaying)
  return 'problem' in result ? result : { ...room, game: result.game, gameId: nextId, nextId: nextId + 1 }
}

function chooseHostPlaying(room: RoomState, isHostPlaying: boolean): RoomState | Problem {
  const game = room.game && setHostPlaying(room.game, isHostPlaying)
  return game && game === room.game ? NOT_NOW : { ...room, isHostPlaying, game }
}

function answerRequest(room: RoomState, id: number, isAdmitted: boolean): RoomState | Problem {
  const request = room.requests.find(waiting => waiting.id === id && !waiting.isRefused)
  const player = room.players.find(waiting => waiting.id === request?.player)
  if (!request || !player) return { problem: 'That device is no longer waiting.' }
  if (isAdmitted) return shareName(room, player, request.key)
  return { ...room, requests: room.requests.map(other => (other === request ? { ...other, isRefused: true } : other)) }
}

type GameAction = Extract<Action, { after: number }>

function withHostChange(room: RoomState, game: Game | null): RoomState {
  const revision = room.revision + 1
  return { ...room, game, revision, hostRevision: revision }
}

function applyGameAction(room: RoomState, action: GameAction, now: number): RoomState | Problem {
  const { game, revision, hostRevision } = room
  if (!game) return NOT_NOW
  if (action.after > revision || action.after < hostRevision) return room
  const unseenBuzzes = revision - action.after
  if (action.type === 'discard') return { ...withHostChange(room, null), requests: [] }
  if (action.type === 'undo') return withHostChange(room, undoSeenStep(game, game.steps.length - unseenBuzzes))
  if (unseenBuzzes > 0 && revealsAnswer(action.move)) return room
  const changed = makeMove(game, action.move, now)
  if (changed !== game) return withHostChange(room, changed)
  return unseenBuzzes > 0 ? room : NOT_NOW
}

type Context = { now: number; gameNumbers: number[] }

function applyHostAction(room: RoomState, action: Action, { now, gameNumbers }: Context): RoomState | Problem {
  switch (action.type) {
    case 'join':
    case 'share':
    case 'leave':
    case 'buzz':
      return room
    case 'host-playing':
      return chooseHostPlaying(room, action.isHostPlaying)
    case 'admit':
    case 'refuse':
      return answerRequest(room, action.request, action.type === 'admit')
    case 'move':
    case 'undo':
    case 'discard':
      return applyGameAction(room, action, now)
    case 'start':
      return room.game ? room : start(room)
    case 'choose-game':
      if (room.game || !gameNumbers.includes(action.gameNumber)) return NOT_NOW
      return { ...room, gameNumber: action.gameNumber }
  }

  if (room.game) return NAMES_FIXED
  if (action.type === 'add') {
    const problem = nameProblem(room.players, action.name)
    return problem ? { problem } : addPlayer(room, action.name, [])
  }
  const chosen = room.players.find(({ id }) => id === action.player)
  if (!chosen) return NAME_GONE
  if (action.type === 'rename') return rename(room, chosen, action.name)
  if (action.type === 'starter') return { ...room, starterId: chosen.id }
  return withPlayers(room, room.players.filter(player => player !== chosen))
}

export const applyAction = (room: RoomState, key: string, action: Action, context: Context): RoomState | Problem =>
  key === room.hostKey ? applyHostAction(room, action, context) : applyGuestAction(room, key, action)

type Surroundings = { bank: BankGame; connectedKeys: Set<string>; urlOf: (pictureFile: string) => string }

export function viewFor(room: RoomState, { key, isBoard }: Viewer, surroundings: Surroundings): RoomView {
  const { bank, connectedKeys, urlOf } = surroundings
  const { game, gameNumber, starterId, isHostPlaying, revision, hostRevision } = room
  const shared: SharedView = {
    hasStarted: game !== null,
    players: room.players.map(({ id, name, devices }) => ({
      id,
      name,
      devices: devices.length,
      connected: devices.filter(device => connectedKeys.has(device)).length,
    })),
  }
  if (isBoard) return { ...shared, role: 'board', game: game && viewOf(game, bank, 'board', urlOf) }
  if (key === room.hostKey) {
    const requests = room.requests
      .filter(request => !request.isRefused && connectedKeys.has(request.key))
      .map(({ id, player }) => ({ id, player }))
    const hostGame = game && viewOf(game, bank, 'host', urlOf)
    return { ...shared, role: 'host', gameNumber, starterId, isHostPlaying, requests, game: hostGame, revision, hostRevision }
  }
  const current = playerWith(room, key)
  if (current) return { ...shared, role: 'player', you: current.id, game: game && viewOf(game, bank, 'board', urlOf) }
  const request = requestFrom(room, key)
  return { ...shared, role: 'visitor', request: request ? { player: request.player, isRefused: request.isRefused } : null }
}
