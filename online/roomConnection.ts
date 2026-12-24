import { onDeviceClock } from '../src/game/view.ts'
import { createObservable } from '../src/windows/observable.ts'
import { deviceKey } from './device.ts'
import { type Action, type Hello, NO_ROOM_CLOSE_CODE, PING, type ServerMessage, newDeviceKey } from './room/messages.ts'
import type { RoomView } from './room/room.ts'

const FIRST_RETRY_MS = 500
const LONGEST_RETRY_MS = 10_000
const OPEN_WITHIN_MS = 10_000
const PING_EVERY_MS = 5000
const ANSWER_WITHIN_MS = 5000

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
  const page = newDeviceKey()
  let socket: WebSocket | null = null
  let nextStep: ReturnType<typeof setTimeout>
  let failures = 0
  let attempts = 0
  let lastSignalAt = 0
  let aheadOfServer = Infinity

  const change = (changes: Partial<ConnectionView>) => view.set({ ...view.get(), ...changes })
  const planNext = (step: () => void, delay: number) => {
    clearTimeout(nextStep)
    nextStep = setTimeout(step, delay)
  }

  const abandonSocket = () => {
    if (!socket) return
    socket.onopen = socket.onmessage = socket.onclose = null
    socket.close()
    socket = null
  }
  const retryLater = () => {
    abandonSocket()
    change({ status: 'connecting' })
    planNext(connect, retryDelay(failures))
    failures += 1
  }

  const ping = () => {
    if (socket?.readyState !== WebSocket.OPEN) return
    planNext(retryLater, ANSWER_WITHIN_MS)
    lastSignalAt = Date.now()
    socket.send(PING)
  }

  const receive = (message: ServerMessage) => {
    failures = 0
    planNext(ping, lastSignalAt + PING_EVERY_MS - Date.now())
    if (message.type === 'problem') change({ problem: message.problem })
    if (message.type !== 'room') return
    aheadOfServer = Math.min(aheadOfServer, Date.now() - message.sentAt)
    change({ status: 'connected', room: withDeviceClock(message.room, aheadOfServer) })
  }

  function connect() {
    const opened = new WebSocket(address)
    socket = opened
    attempts += 1
    const hello: Hello = { type: 'hello', key: deviceKey(), isBoard, page, attempt: attempts }
    planNext(retryLater, OPEN_WITHIN_MS)
    opened.onopen = () => {
      lastSignalAt = Date.now()
      opened.send(JSON.stringify(hello))
    }
    opened.onmessage = ({ data }: MessageEvent<string>) => receive(JSON.parse(data) as ServerMessage)
    opened.onclose = ({ code: reason }) => {
      if (reason !== NO_ROOM_CLOSE_CODE) return retryLater()
      clearTimeout(nextStep)
      change({ status: 'missing' })
    }
  }

  const checkNow = () => {
    if (view.get().status === 'missing' || document.visibilityState === 'hidden') return
    if (socket) ping()
    else connect()
  }

  const act = (action: Action) => {
    change({ problem: null })
    if (socket?.readyState !== WebSocket.OPEN) return false
    socket.send(JSON.stringify(action))
    return true
  }

  addEventListener('online', checkNow)
  document.addEventListener('visibilitychange', checkNow)
  connect()
  return { view, act }
}

export type RoomConnection = ReturnType<typeof createRoomConnection>
