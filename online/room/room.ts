import { MAX_PLAYERS } from '../../src/game/game.ts'
import { MAX_NAME_LENGTH, comparableName } from '../../src/game/setup.ts'
import type { Action } from './messages.ts'

type RoomPlayer = { id: number; name: string; devices: string[] }

export type RoomState = {
  gameNumber: number
  hostKey: string
  players: RoomPlayer[]
  starterId: number | null
  nextId: number
}

export type PlayerView = { id: number; name: string; devices: number; connected: number }

export type RoomView = {
  role: 'host' | 'player' | 'visitor'
  you: number | null
  gameNumber?: number
  players: PlayerView[]
  starterId: number | null
}

type Problem = { problem: string }

const NAME_GONE: Problem = { problem: 'That name is no longer in the game.' }

export const newRoom = (hostKey: string, gameNumber: number): RoomState => ({
  gameNumber,
  hostKey,
  players: [],
  starterId: null,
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

const shareName = (room: RoomState, { id, devices }: RoomPlayer, key: string) =>
  changePlayer(room, id, { devices: [...devices, key] })

function join(room: RoomState, key: string, name: string): RoomState | Problem {
  const taken = sameName(room.players, name)
  if (taken?.devices.length) return { problem: `${taken.name} is already here. Choose ${taken.name} below to share that name.` }
  if (taken) return shareName(room, taken, key)
  const problem = nameProblem(room.players, name)
  return problem ? { problem } : addPlayer(room, name, [key])
}

function rename(room: RoomState, renamed: RoomPlayer, name: string): RoomState | Problem {
  const problem = nameProblem(room.players.filter(player => player !== renamed), name)
  return problem ? { problem } : changePlayer(room, renamed.id, { name: name.trim() })
}

export function applyAction(room: RoomState, key: string, action: Action): RoomState | Problem {
  const isHost = key === room.hostKey
  const current = playerWith(room, key)
  const chosen = 'player' in action ? room.players.find(({ id }) => id === action.player) : undefined

  switch (action.type) {
    case 'join':
      return isHost || current ? room : join(room, key, action.name)
    case 'share':
      if (isHost || current) return room
      return chosen ? shareName(room, chosen, key) : NAME_GONE
    case 'leave':
      return current ? changePlayer(room, current.id, { devices: current.devices.filter(device => device !== key) }) : room
  }

  if (!isHost) return { problem: 'Only the host can do that.' }
  if (action.type === 'add') {
    const problem = nameProblem(room.players, action.name)
    return problem ? { problem } : addPlayer(room, action.name, [])
  }
  if (!chosen) return NAME_GONE
  if (action.type === 'rename') return rename(room, chosen, action.name)
  if (action.type === 'starter') return { ...room, starterId: chosen.id }
  return withPlayers(room, room.players.filter(player => player !== chosen))
}

export function viewFor(room: RoomState, key: string, connectedKeys: Set<string>): RoomView {
  const isHost = key === room.hostKey
  const current = playerWith(room, key)
  return {
    role: isHost ? 'host' : current ? 'player' : 'visitor',
    you: current?.id ?? null,
    ...(isHost && { gameNumber: room.gameNumber }),
    players: room.players.map(({ id, name, devices }) => ({
      id,
      name,
      devices: devices.length,
      connected: devices.filter(device => connectedKeys.has(device)).length,
    })),
    starterId: room.starterId,
  }
}
