import { onDeviceClock } from '../src/game/view.ts'
import { createObservable } from '../src/windows/observable.ts'
import { deviceKey } from './device.ts'
import { type Action, type ClientMessage, NO_ROOM_CLOSE_CODE, type ServerMessage } from './room/messages.ts'
import type { RoomView } from './room/room.ts'

const FIRST_RETRY_MS = 500
const LONGEST_RETRY_MS = 10_000

export type ConnectionView = {
  status: 'connecting' | 'connected' | 'missing'
  room: RoomView | null
  problem: string | null
}

const retryDelay = (failures: number) =>
  Math.min(LONGEST_RETRY_MS, FIRST_RETRY_MS * 2 ** failures) * (0.5 + Math.random() / 2)

const withDeviceClock = (room: RoomView, aheadOfServer: number): RoomView =>
  'game' in room && room.game ? { ...room, game: onDeviceClock(room.game, aheadOfServer) } : room

export function createRoomConnection(code: string, isBoard: boolean) {
  const view = createObservable<ConnectionView>({ status: 'connecting', room: null, problem: null })
  const address = new URL(`/api/rooms/${code}/connect`, location.href.replace(/^http/, 'ws'))
  let socket: WebSocket
  let failures = 0
  let aheadOfServer = Infinity

  const change = (changes: Partial<ConnectionView>) => view.set({ ...view.get(), ...changes })
  const send = (message: ClientMessage) => {
    if (socket.readyState !== WebSocket.OPEN) return false
    socket.send(JSON.stringify(message))
    return true
  }

  const connect = () => {
    socket = new WebSocket(address)
    socket.onopen = () => send({ type: 'hello', key: deviceKey(), isBoard })
    socket.onmessage = ({ data }: MessageEvent<string>) => {
      const message = JSON.parse(data) as ServerMessage
      if (message.type === 'problem') return change({ problem: message.problem })
      failures = 0
      aheadOfServer = Math.min(aheadOfServer, Date.now() - message.sentAt)
      change({ status: 'connected', room: withDeviceClock(message.room, aheadOfServer) })
    }
    socket.onclose = ({ code: reason }) => {
      if (reason === NO_ROOM_CLOSE_CODE) return change({ status: 'missing' })
      change({ status: 'connecting' })
      setTimeout(connect, retryDelay(failures))
      failures += 1
    }
  }

  const act = (action: Action) => {
    change({ problem: null })
    return send(action)
  }

  connect()
  return { view, act }
}

export type RoomConnection = ReturnType<typeof createRoomConnection>
