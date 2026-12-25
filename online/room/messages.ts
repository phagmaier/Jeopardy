import { type CluePosition, GAME_LENGTHS, type GameOptions, type Move, RULES } from '../../src/game/game.ts'
import { AVATARS, type Avatar, LOOK_COLORS, type LookColor } from '../../src/game/looks.ts'
import type { WrittenAnswer } from './finalEntries.ts'
import type { RoomView } from './room.ts'

export type Action =
  | { type: 'join'; name: string }
  | { type: 'share'; player: number }
  | { type: 'leave' }
  | ({ type: 'pick' } & CluePosition)
  | ({ type: 'buzz' } & CluePosition)
  | ({ type: 'daily-double-bet'; amount: number } & CluePosition)
  | { type: 'final-bet'; amount: number }
  | ({ type: 'final-answer' } & WrittenAnswer)
  | { type: 'add'; name: string }
  | { type: 'rename'; player: number; name: string }
  | { type: 'remove'; player: number }
  | { type: 'starter'; player: number }
  | { type: 'choose-avatar'; player: number; avatar: Avatar }
  | { type: 'choose-color'; player: number; color: LookColor }
  | { type: 'choose-game'; gameNumber: number }
  | { type: 'choose-rules'; rules: GameOptions['rules'] }
  | { type: 'choose-length'; length: GameOptions['length'] }
  | { type: 'host-playing'; isHostPlaying: boolean }
  | { type: 'reading-time'; hasReadingTime: boolean }
  | { type: 'start' }
  | { type: 'admit'; request: number }
  | { type: 'refuse'; request: number }
  | { type: 'move'; after: number; move: Move }
  | { type: 'show-entry'; after: number }
  | { type: 'undo'; after: number }
  | { type: 'discard'; after: number }

export type Hello = { type: 'hello'; key: string; isBoard: boolean; page: string; attempt: number }
export type ClientMessage = Hello | Action
export type ServerMessage =
  | { type: 'room'; room: RoomView; sentAt: number }
  | { type: 'problem'; problem: string }
  | { type: 'pong' }

export const PING = JSON.stringify({ type: 'ping' })
export const PONG = JSON.stringify({ type: 'pong' } satisfies ServerMessage)
export const NO_ROOM_CLOSE_CODE = 4404

const keyPattern = /^[0-9a-f]{32}$/

export const newDeviceKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')

export const isDeviceKey = (value: unknown): value is string => typeof value === 'string' && keyPattern.test(value)

const fieldsOf = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? { ...value } : {}

function readJson(text: string): Record<string, unknown> {
  try {
    return fieldsOf(JSON.parse(text))
  } catch {
    return {}
  }
}

const isNumber = (value: unknown) => typeof value === 'number'

function parseMove(value: unknown): Move | null {
  const { type, category, row, player, amount, score } = fieldsOf(value)
  switch (type) {
    case 'final':
    case 'next-speaker':
    case 'show':
    case 'nobody':
    case 'close':
      return { type }
    case 'open':
      return isNumber(category) && isNumber(row) ? { type, category, row } : null
    case 'lock':
    case 'right':
    case 'wrong':
      return isNumber(player) ? { type, player } : null
    case 'bet':
      return isNumber(amount) ? { type, amount } : null
    case 'correct':
      return isNumber(player) && isNumber(score) ? { type, player, score } : null
    default:
      return null
  }
}

export function parseClientMessage(text: string): ClientMessage | null {
  const {
    type, key, isBoard, page, attempt, name, player, gameNumber, isHostPlaying, hasReadingTime, rules, length, request, after, move, category,
    row, amount, text: answer, isDone, edit, avatar, color,
  } = readJson(text)
  switch (type) {
    case 'hello':
      return isDeviceKey(key) && isDeviceKey(page) && isNumber(attempt) ? { type, key, isBoard: isBoard === true, page, attempt } : null
    case 'leave':
    case 'start':
      return { type }
    case 'join':
    case 'add':
      return typeof name === 'string' ? { type, name } : null
    case 'share':
    case 'remove':
    case 'starter':
      return isNumber(player) ? { type, player } : null
    case 'rename':
      return isNumber(player) && typeof name === 'string' ? { type, player, name } : null
    case 'choose-avatar': {
      const chosen = AVATARS.find(known => known === avatar)
      return isNumber(player) && chosen ? { type, player, avatar: chosen } : null
    }
    case 'choose-color': {
      const chosen = LOOK_COLORS.find(known => known === color)
      return isNumber(player) && chosen ? { type, player, color: chosen } : null
    }
    case 'pick':
    case 'buzz':
      return isNumber(category) && isNumber(row) ? { type, category, row } : null
    case 'daily-double-bet':
      return isNumber(category) && isNumber(row) && isNumber(amount) ? { type, category, row, amount } : null
    case 'final-bet':
      return isNumber(amount) ? { type, amount } : null
    case 'final-answer':
      return typeof answer === 'string' && typeof isDone === 'boolean' && isNumber(edit) ? { type, text: answer, isDone, edit } : null
    case 'choose-game':
      return isNumber(gameNumber) ? { type, gameNumber } : null
    case 'choose-rules': {
      const chosen = RULES.find(known => known === rules)
      return chosen ? { type, rules: chosen } : null
    }
    case 'choose-length': {
      const chosen = GAME_LENGTHS.find(known => known === length)
      return chosen ? { type, length: chosen } : null
    }
    case 'host-playing':
      return typeof isHostPlaying === 'boolean' ? { type, isHostPlaying } : null
    case 'reading-time':
      return typeof hasReadingTime === 'boolean' ? { type, hasReadingTime } : null
    case 'admit':
    case 'refuse':
      return isNumber(request) ? { type, request } : null
    case 'show-entry':
    case 'undo':
    case 'discard':
      return isNumber(after) ? { type, after } : null
    case 'move': {
      const parsed = parseMove(move)
      return isNumber(after) && parsed ? { type, after, move: parsed } : null
    }
    default:
      return null
  }
}
