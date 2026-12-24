import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { type Hello, NO_ROOM_CLOSE_CODE, PING, PONG } from './room/messages.ts'
import { createRoomConnection } from './roomConnection.ts'

class FakeSocket {
  static readonly OPEN = 1
  static opened: FakeSocket[] = []
  readyState = 0
  sent: string[] = []
  isClosed = false
  onopen: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null
  onclose: ((event: { code: number }) => void) | null = null

  constructor() {
    FakeSocket.opened.push(this)
  }
  send(text: string) {
    this.sent.push(text)
  }
  close() {
    this.isClosed = true
  }
  welcome() {
    this.readyState = FakeSocket.OPEN
    this.onopen?.()
    this.receive(JSON.stringify({ type: 'room', sentAt: Date.now(), room: { role: 'visitor' } }))
  }
  receive(data: string) {
    this.onmessage?.({ data })
  }
  answerPings() {
    this.send = text => {
      this.sent.push(text)
      if (text === PING) this.receive(PONG)
    }
  }
}

let page: EventTarget
let windowEvents: EventTarget
const latest = () => FakeSocket.opened.at(-1)!
const helloFrom = (socket: FakeSocket) => JSON.parse(socket.sent[0]!) as Hello

beforeEach(() => {
  vi.useFakeTimers()
  FakeSocket.opened = []
  page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  windowEvents = new EventTarget()
  vi.stubGlobal('WebSocket', FakeSocket)
  vi.stubGlobal('location', { href: 'https://quiz.example/CDFHJ' })
  vi.stubGlobal('document', page)
  vi.stubGlobal('addEventListener', windowEvents.addEventListener.bind(windowEvents))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function connected() {
  const connection = createRoomConnection('CDFHJ', false)
  latest().welcome()
  expect(connection.view.get().status).toBe('connected')
  return connection
}

test('a connection that stops answering is noticed within 10 seconds and replaced, as the same page', () => {
  const { view, act } = connected()
  const stalled = latest()
  vi.advanceTimersByTime(10_000)
  expect(view.get().status).toBe('connecting')
  expect(stalled.isClosed).toBe(true)
  expect(act({ type: 'leave' })).toBe(false)
  vi.advanceTimersByTime(500)
  expect(FakeSocket.opened).toHaveLength(2)
  latest().welcome()
  expect(view.get().status).toBe('connected')
  const { attempt, ...sender } = helloFrom(stalled)
  expect(helloFrom(latest())).toEqual({ ...sender, attempt: attempt + 1 })
})

test('a connection that keeps answering stays', () => {
  const { view } = connected()
  latest().answerPings()
  vi.advanceTimersByTime(120_000)
  expect(view.get().status).toBe('connected')
  expect(FakeSocket.opened).toHaveLength(1)
})

test('a page that only watches keeps pinging while other people’s changes stream in', () => {
  const { view } = connected()
  latest().answerPings()
  for (let second = 0; second < 30; second++) {
    vi.advanceTimersByTime(1000)
    latest().receive(JSON.stringify({ type: 'room', sentAt: Date.now(), room: { role: 'visitor' } }))
  }
  expect(view.get().status).toBe('connected')
  expect(latest().sent.filter(text => text === PING).length).toBeGreaterThanOrEqual(5)
})

test('an attempt that never opens is given up, and another follows', () => {
  createRoomConnection('CDFHJ', false)
  vi.advanceTimersByTime(10_500)
  expect(FakeSocket.opened).toHaveLength(2)
  expect(FakeSocket.opened[0]!.isClosed).toBe(true)
})

test('a page that is looked at again retries at once, and checks a connection it still has', () => {
  connected()
  for (let failure = 0; failure < 8; failure++) {
    latest().onclose?.({ code: 1006 })
    vi.advanceTimersByTime(10_000)
  }
  latest().onclose?.({ code: 1006 })
  const attempts = FakeSocket.opened.length
  windowEvents.dispatchEvent(new Event('online'))
  expect(FakeSocket.opened).toHaveLength(attempts + 1)
  latest().welcome()
  page.dispatchEvent(new Event('visibilitychange'))
  expect(latest().sent).toContain(PING)
})

test('a room that is gone isn’t tried again', () => {
  const { view } = connected()
  latest().onclose?.({ code: NO_ROOM_CLOSE_CODE })
  windowEvents.dispatchEvent(new Event('online'))
  vi.advanceTimersByTime(60_000)
  expect(view.get().status).toBe('missing')
  expect(FakeSocket.opened).toHaveLength(1)
})
