import type { RoomView } from './room.ts'

export type Action =
  | { type: 'join'; name: string }
  | { type: 'share'; player: number }
  | { type: 'leave' }
  | { type: 'add'; name: string }
  | { type: 'rename'; player: number; name: string }
  | { type: 'remove'; player: number }
  | { type: 'starter'; player: number }

export type ClientMessage = { type: 'hello'; key: string } | Action
export type ServerMessage = { type: 'room'; room: RoomView } | { type: 'problem'; problem: string }

export const NO_ROOM_CLOSE_CODE = 4404

const keyPattern = /^[0-9a-f]{32}$/

export const newDeviceKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')

export const isDeviceKey = (value: unknown): value is string => typeof value === 'string' && keyPattern.test(value)

function readJson(text: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text)
    return typeof value === 'object' && value !== null ? { ...value } : {}
  } catch {
    return {}
  }
}

export function parseClientMessage(text: string): ClientMessage | null {
  const { type, key, name, player } = readJson(text)
  const hasName = typeof name === 'string'
  const hasPlayer = typeof player === 'number'
  if (type === 'hello' && isDeviceKey(key)) return { type, key }
  if ((type === 'join' || type === 'add') && hasName) return { type, name }
  if ((type === 'share' || type === 'remove' || type === 'starter') && hasPlayer) return { type, player }
  if (type === 'rename' && hasPlayer && hasName) return { type, player, name }
  if (type === 'leave') return { type }
  return null
}
