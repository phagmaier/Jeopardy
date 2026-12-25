import type { BankGame, Picture } from '../../src/bank/format.ts'
import {
  type CluePosition, DEFAULT_OPTIONS, GAME_LENGTHS, type Game, type GameOptions, type GameState, MAX_PLAYERS, type Move, RULES, haveBuzzersOpened, isPicking,
  makeMove, revealsAnswer, setHostPlaying, setReadingTime, stateOf, takeStep, undoSeenStep,
} from '../../src/game/game.ts'
import { type Look, freeLook, isLook, isTaken, withUsableLooks } from '../../src/game/looks.ts'
import { MAX_NAME_LENGTH, comparableName, createGame, hasValidOptions } from '../../src/game/setup.ts'
import { type Audience, type GameView, type PictureCredit, viewOf } from '../../src/game/view.ts'
import { type FinalEntries, type FinalEntry, betToShow, entryOf, placeBet, writeAnswer } from './finalEntries.ts'
import type { Action } from './messages.ts'

type RoomPlayer = { id: number; name: string; look: Look; devices: string[] }
type DeviceRequest = { id: number; key: string; player: number; isRefused: boolean }

export type RoomState = GameOptions & {
  gameNumber: number
  hostKey: string
  players: RoomPlayer[]
  starterId: number | null
  requests: DeviceRequest[]
  game: Game | null
  gameId: number
  revision: number
  hostRevision: number
  finalEntries: FinalEntries
  hasLostGame: boolean
  nextId: number
}

export type Viewer = { key: string; isBoard: boolean }

export type PlayerView = { id: number; name: string; look: Look; devices: number; connected: number }

type SharedView = { players: PlayerView[]; hasStarted: boolean; isHostConnected: boolean }

export type HostRoomView = SharedView & {
  role: 'host'
  gameNumber: number
  starterId: number | null
  isHostPlaying: boolean
  hasReadingTime: boolean
  rules: GameOptions['rules']
  length: GameOptions['length']
  requests: { id: number; player: number }[]
  game: GameView | null
  revision: number
  hostRevision: number
  finalEntries: { hasBet: boolean; isAnswerDone: boolean }[]
  hasLostGame: boolean
}
export type PlayerRoomView = SharedView & { role: 'player'; you: number; game: GameView | null; finalEntry: FinalEntry | null }
export type VisitorRoomView = SharedView & { role: 'visitor'; request: { player: number; isRefused: boolean } | null }
export type BoardRoomView = SharedView & { role: 'board'; game: GameView | null }
export type RoomView = HostRoomView | PlayerRoomView | VisitorRoomView | BoardRoomView

type Problem = { problem: string }

export const MAX_DEVICES = 40

const NAME_GONE: Problem = { problem: 'That name is no longer in the game.' }
const NAMES_FIXED: Problem = { problem: 'Names and looks are fixed once the game starts.' }
const HOST_ONLY: Problem = { problem: 'Only the host can do that.' }
const LOOK_TAKEN: Problem = { problem: 'Another name has just taken that. Pick something else.' }
const NOT_NOW: Problem = { problem: 'That can’t be done now.' }
const TOO_MANY_DEVICES: Problem = { problem: 'Too many devices have joined this game. Ask the host to make room.' }

export const newRoom = (hostKey: string, gameNumber: number): RoomState => ({
  ...DEFAULT_OPTIONS,
  gameNumber,
  hostKey,
  players: [],
  starterId: null,
  requests: [],
  game: null,
  gameId: 0,
  revision: 0,
  hostRevision: 0,
  finalEntries: {},
  hasLostGame: false,
  nextId: 1,
})

function isReadable(game: Game): boolean {
  try {
    stateOf(game)
    return hasValidOptions(game)
  } catch {
    return false
  }
}

const withLooks = (players: RoomPlayer[]) =>
  players.reduce<RoomPlayer[]>((earlier, player) => {
    const others = earlier.map(({ look }) => look)
    const hasOwnLook = isLook(player.look) && !isTaken(player.look, others)
    return [...earlier, hasOwnLook ? player : { ...player, look: freeLook(others) }]
  }, [])

const knownChoices = ({ rules, length }: RoomState) => ({
  rules: RULES.includes(rules) ? rules : DEFAULT_OPTIONS.rules,
  length: GAME_LENGTHS.includes(length) ? length : DEFAULT_OPTIONS.length,
})

const upToDate = (stored: RoomState): RoomState => ({
  ...DEFAULT_OPTIONS,
  ...stored,
  ...knownChoices(stored),
  players: withLooks(stored.players),
  game: stored.game && withUsableLooks({ ...DEFAULT_OPTIONS, ...stored.game }),
})

export function resumeRoom(stored: RoomState, gameNumbers: number[]): RoomState {
  const saved = upToDate(stored)
  const isInBank = gameNumbers.includes(saved.gameNumber)
  if (isInBank && (!saved.game || isReadable(saved.game))) return saved
  return {
    ...saved,
    gameNumber: isInBank ? saved.gameNumber : gameNumbers[0]!,
    game: null,
    requests: [],
    hasLostGame: saved.game !== null || saved.hasLostGame,
  }
}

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
  const player = { id: room.nextId, name: name.trim(), look: freeLook(room.players.map(({ look }) => look)), devices }
  return withPlayers({ ...room, nextId: room.nextId + 1 }, [...room.players, player])
}

const requestFrom = (room: RoomState, key: string) => room.requests.find(request => request.key === key)

const withoutRequest = (room: RoomState, key: string): RoomState =>
  requestFrom(room, key) ? { ...room, requests: room.requests.filter(request => request.key !== key) } : room

const releaseName = (room: RoomState, { id, devices }: RoomPlayer, key: string) =>
  changePlayer(room, id, { devices: devices.filter(device => device !== key) })

export function changeHost(room: RoomState, key: string): RoomState {
  if (key === room.hostKey) return room
  const current = playerWith(room, key)
  return { ...withoutRequest(current ? releaseName(room, current, key) : room, key), hostKey: key }
}

const isFull = ({ players, requests }: RoomState) =>
  players.reduce((total, { devices }) => total + devices.length, requests.length) >= MAX_DEVICES

function makeSpace(room: RoomState, key: string, connectedKeys: Set<string>): RoomState {
  if (requestFrom(room, key) || !isFull(room)) return room
  return { ...room, requests: room.requests.filter(request => !request.isRefused && connectedKeys.has(request.key)) }
}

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

function share(room: RoomState, key: string, player: number): RoomState | Problem {
  const chosen = room.players.find(({ id }) => id === player)
  if (!chosen) return NAME_GONE
  return room.game && chosen.devices.length ? askToShare(room, chosen.id, key) : shareName(room, chosen, key)
}

function rename(room: RoomState, renamed: RoomPlayer, name: string): RoomState | Problem {
  const problem = nameProblem(room.players.filter(player => player !== renamed), name)
  return problem ? { problem } : changePlayer(room, renamed.id, { name: name.trim() })
}

export const looksOfOthers = (players: { id: number; look: Look }[], player: number) =>
  players.filter(({ id }) => id !== player).map(({ look }) => look)

type LookAction = Extract<Action, { type: 'choose-avatar' | 'choose-color' }>

function chooseLook(room: RoomState, { id, look }: RoomPlayer, action: LookAction): RoomState | Problem {
  if (room.game) return NAMES_FIXED
  const change = action.type === 'choose-avatar' ? { avatar: action.avatar } : { color: action.color }
  return isTaken(change, looksOfOthers(room.players, id)) ? LOOK_TAKEN : changePlayer(room, id, { look: { ...look, ...change } })
}

const withGuestChange = (room: RoomState, game: Game): RoomState =>
  game === room.game ? room : { ...room, game, revision: room.revision + 1 }

const isOpen = ({ open }: GameState, { category, row }: CluePosition) => open?.category === category && open.row === row

const withFinalEntries = (room: RoomState, finalEntries: FinalEntries): RoomState =>
  finalEntries === room.finalEntries ? room : { ...room, finalEntries }

type Context = { now: number; gameNumbers: number[]; connectedKeys: Set<string>; answerCountdownSeconds: number }

type GameEntry = Extract<Action, { type: 'pick' | 'buzz' | 'daily-double-bet' | 'final-bet' | 'final-answer' }>

function applyGameEntry(room: RoomState, player: number, action: GameEntry, { now, connectedKeys }: Context): RoomState {
  const { game, finalEntries } = room
  if (!game) return room
  const state = stateOf(game)
  switch (action.type) {
    case 'pick': {
      const { category, row } = action
      const mayPick = game.isHostPlaying && isPicking(state, player) && connectedKeys.has(room.hostKey)
      return mayPick ? withGuestChange(room, makeMove(game, { type: 'open', category, row }, now)) : room
    }
    case 'buzz': {
      const isInTime = isOpen(state, action) && state.open !== null && haveBuzzersOpened(state.open, now)
      return isInTime ? withGuestChange(room, takeStep(game, { type: 'buzz', player, buzzedAt: now })) : room
    }
    case 'daily-double-bet': {
      const isPicker = isOpen(state, action) && state.open?.dailyDouble?.player === player
      return isPicker ? withGuestChange(room, makeMove(game, { type: 'bet', amount: action.amount }, now)) : room
    }
    case 'final-bet':
      return withFinalEntries(room, placeBet(finalEntries, state, player, action.amount))
    case 'final-answer':
      return withFinalEntries(room, writeAnswer(finalEntries, state, player, action, now))
  }
}

function applyGuestAction(room: RoomState, key: string, action: Action, context: Context): RoomState | Problem {
  const current = playerWith(room, key)
  switch (action.type) {
    case 'join':
    case 'share': {
      if (current) return room
      const roomWithSpace = makeSpace(room, key, context.connectedKeys)
      if (isFull(roomWithSpace) && !requestFrom(room, key)) return TOO_MANY_DEVICES
      return action.type === 'join' ? join(roomWithSpace, key, action.name) : share(roomWithSpace, key, action.player)
    }
    case 'leave':
      if (!current) return withoutRequest(room, key)
      return releaseName(room, current, key)
    case 'choose-avatar':
    case 'choose-color':
      return current?.id === action.player ? chooseLook(room, current, action) : HOST_ONLY
    case 'pick':
    case 'buzz':
    case 'daily-double-bet':
    case 'final-bet':
    case 'final-answer':
      return current ? applyGameEntry(room, room.players.indexOf(current), action, context) : room
    default:
      return HOST_ONLY
  }
}

function start(room: RoomState): RoomState | Problem {
  const { players, starterId, gameNumber, isHostPlaying, hasReadingTime, rules, length, nextId } = room
  const starter = players.findIndex(({ id }) => id === starterId)
  const names = players.map(({ name }) => name)
  const looks = players.map(({ look }) => look)
  const result = createGame(names, starter, gameNumber, { isHostPlaying, hasReadingTime, rules, length }, looks)
  if ('problem' in result) return result
  return { ...room, game: result.game, finalEntries: {}, hasLostGame: false, gameId: nextId, nextId: nextId + 1 }
}

function chooseHostPlaying(room: RoomState, isHostPlaying: boolean): RoomState | Problem {
  const game = room.game && setHostPlaying(room.game, isHostPlaying)
  return game && game === room.game ? NOT_NOW : { ...room, isHostPlaying, game }
}

function chooseReadingTime(room: RoomState, hasReadingTime: boolean): RoomState | Problem {
  const game = room.game && setReadingTime(room.game, hasReadingTime)
  return game && game === room.game ? NOT_NOW : { ...room, hasReadingTime, game }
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

function moveFor(action: Extract<GameAction, { type: 'move' | 'show-entry' }>, room: RoomState, game: Game): Move | null {
  if (action.type === 'move') return action.move
  const amount = betToShow(room.finalEntries, stateOf(game))
  return amount === null ? null : { type: 'bet', amount }
}

function applyGameAction(room: RoomState, action: GameAction, { now, answerCountdownSeconds }: Context): RoomState | Problem {
  const { game, revision, hostRevision } = room
  if (!game) return NOT_NOW
  if (action.after > revision || action.after < hostRevision) return room
  const unseenSteps = revision - action.after
  if (action.type === 'discard') return { ...withHostChange(room, null), requests: [] }
  if (action.type === 'undo') return withHostChange(room, undoSeenStep(game, game.steps.length - unseenSteps))
  const move = moveFor(action, room, game)
  if (unseenSteps > 0 && move && revealsAnswer(move)) return room
  const changed = move ? makeMove(game, move, now, answerCountdownSeconds) : game
  if (changed !== game) return withHostChange(room, changed)
  return unseenSteps > 0 ? room : NOT_NOW
}

function applyHostAction(room: RoomState, action: Action, context: Context): RoomState | Problem {
  switch (action.type) {
    case 'join':
    case 'share':
    case 'leave':
    case 'pick':
    case 'buzz':
    case 'daily-double-bet':
    case 'final-bet':
    case 'final-answer':
      return room
    case 'host-playing':
      return chooseHostPlaying(room, action.isHostPlaying)
    case 'reading-time':
      return chooseReadingTime(room, action.hasReadingTime)
    case 'admit':
    case 'refuse':
      return answerRequest(room, action.request, action.type === 'admit')
    case 'move':
    case 'show-entry':
    case 'undo':
    case 'discard':
      return applyGameAction(room, action, context)
    case 'start':
      return room.game ? room : start(room)
    case 'choose-game':
      if (room.game || !context.gameNumbers.includes(action.gameNumber)) return NOT_NOW
      return { ...room, gameNumber: action.gameNumber }
    case 'choose-rules':
      return room.game ? NOT_NOW : { ...room, rules: action.rules }
    case 'choose-length':
      return room.game ? NOT_NOW : { ...room, length: action.length }
  }

  if (room.game) return NAMES_FIXED
  if (action.type === 'add') {
    const problem = nameProblem(room.players, action.name)
    return problem ? { problem } : addPlayer(room, action.name, [])
  }
  const chosen = room.players.find(({ id }) => id === action.player)
  if (!chosen) return NAME_GONE
  if (action.type === 'choose-avatar' || action.type === 'choose-color') return chooseLook(room, chosen, action)
  if (action.type === 'rename') return rename(room, chosen, action.name)
  if (action.type === 'starter') return { ...room, starterId: chosen.id }
  return withPlayers(room, room.players.filter(player => player !== chosen))
}

export const applyAction = (room: RoomState, key: string, action: Action, context: Context): RoomState | Problem =>
  key === room.hostKey ? applyHostAction(room, action, context) : applyGuestAction(room, key, action, context)

type Surroundings = {
  bankGame: (gameNumber: number) => BankGame
  connectedKeys: Set<string>
  urlOf: (pictureFile: string) => string
  now: number
}

const creditFor = ({ author, license, source, changes }: Picture): PictureCredit => ({ author, license, source, changes })

export function viewFor(room: RoomState, { key, isBoard }: Viewer, surroundings: Surroundings): RoomView {
  const { bankGame, connectedKeys, urlOf, now } = surroundings
  const { game, gameNumber, starterId, isHostPlaying, hasReadingTime, rules, length, revision, hostRevision } = room
  const state = game && stateOf(game)
  const finalEntry = (player: number) => state && entryOf(room.finalEntries, state, player)
  const showPicture = (picture: Picture, isRevealed: boolean) => ({
    url: urlOf(picture.file),
    description: picture.description,
    credit: isRevealed ? creditFor(picture) : null,
  })
  const gameFor = (audience: Audience) =>
    game && viewOf(game, bankGame(gameNumber), audience, now, showPicture, player => finalEntry(player)?.answer.trim() || null)
  const shared: SharedView = {
    hasStarted: game !== null,
    isHostConnected: connectedKeys.has(room.hostKey),
    players: room.players.map(({ id, name, look, devices }) => ({
      id,
      name,
      look,
      devices: devices.length,
      connected: devices.filter(device => connectedKeys.has(device)).length,
    })),
  }
  if (isBoard) return { ...shared, role: 'board', game: gameFor('board') }
  if (key === room.hostKey) {
    const requests = room.requests
      .filter(request => !request.isRefused && connectedKeys.has(request.key))
      .map(({ id, player }) => ({ id, player }))
    const finalEntries = room.players.map((_, player) => {
      const { bet = null, isAnswerDone = false } = finalEntry(player) ?? {}
      return { hasBet: bet !== null, isAnswerDone }
    })
    return {
      ...shared, role: 'host', gameNumber, starterId, isHostPlaying, hasReadingTime, rules, length, requests, game: gameFor('host'), revision,
      hostRevision, finalEntries,
      hasLostGame: room.hasLostGame,
    }
  }
  const current = playerWith(room, key)
  if (current) {
    return { ...shared, role: 'player', you: current.id, game: gameFor('board'), finalEntry: finalEntry(room.players.indexOf(current)) }
  }
  const request = requestFrom(room, key)
  return { ...shared, role: 'visitor', request: request ? { player: request.player, isRefused: request.isRefused } : null }
}
