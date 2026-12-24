import { createTestServer } from '@cloudflare/test-server'
import { bindings } from 'cf/config'
import { createBuilder } from 'vite'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { type ClientMessage, NO_ROOM_CLOSE_CODE, type ServerMessage, newDeviceKey } from '../room/messages.ts'
import type { RoomView } from '../room/room.ts'

const PASSWORD = 'correct horse'
const serverWithPassword = (password: string) =>
  createTestServer({ workers: [{ projectDir: 'online', envOverrides: { HOST_PASSWORD: bindings.text(password) } }] })
const server = serverWithPassword(PASSWORD)

beforeAll(async () => {
  const builder = await createBuilder({ root: 'online', logLevel: 'error' })
  await builder.buildApp()
  await server.listen()
}, 60_000)

afterAll(() => server.close())

const requestRoom = (body: unknown) =>
  server.fetch('/api/rooms', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })

async function createRoom(key: string): Promise<string> {
  const response = await requestRoom({ password: PASSWORD, gameNumber: 1, key })
  expect(response.status).toBe(201)
  return ((await response.json()) as { code: string }).code
}

async function openSocket(code: string) {
  const { url } = await server.listen()
  return new WebSocket(new URL(`/api/rooms/${code}/connect`, url).href.replace('http', 'ws'))
}

async function connect(code: string, key: string) {
  const socket = await openSocket(code)
  const received: ServerMessage[] = []
  const send = (message: ClientMessage) => socket.send(JSON.stringify(message))
  socket.onmessage = ({ data }) => received.push(JSON.parse(String(data)))
  await new Promise(resolve => { socket.onopen = resolve })
  send({ type: 'hello', key })
  const room = () => received.findLast(message => message.type === 'room')?.room
  return {
    send,
    received,
    close: () => socket.close(),
    waitFor: (isReady: (room: RoomView) => boolean) =>
      expect.poll(() => { const latest = room(); return latest !== undefined && isReady(latest) }).toBe(true),
    names: () => room()?.players.map(({ name }) => name),
    room,
  }
}

test.each([
  ['a wrong password', { password: 'correct', gameNumber: 1, key: newDeviceKey() }, 403],
  ['no password', { gameNumber: 1, key: newDeviceKey() }, 403],
  ['a game the bank doesn’t have', { password: PASSWORD, gameNumber: 99, key: newDeviceKey() }, 400],
  ['a malformed device key', { password: PASSWORD, gameNumber: 1, key: 'x' }, 400],
  ['something other than JSON', '{', 403],
])('creating a room with %s is refused', async (_, body, status) => {
  const response = await requestRoom(body)
  expect(response.status).toBe(status)
  expect(await response.json()).not.toHaveProperty('code')
})

test('nobody can host on a site without a host password', async () => {
  const unconfigured = serverWithPassword('')
  try {
    await unconfigured.listen()
    const body = JSON.stringify({ password: '', gameNumber: 1, key: newDeviceKey() })
    const response = await unconfigured.fetch('/api/rooms', { method: 'POST', body })
    expect(response.status).toBe(500)
    expect(await response.json()).not.toHaveProperty('code')
  } finally {
    await unconfigured.close()
  }
})

test('a code without a room is refused', async () => {
  const socket = await openSocket('CCCCC')
  const closed = await new Promise<CloseEvent>(resolve => { socket.onclose = resolve })
  expect(closed.code).toBe(NO_ROOM_CLOSE_CODE)
})

test('the host and two players see the same names, and a refreshed player keeps theirs', async () => {
  const [hostKey, mayaKey, robKey] = [newDeviceKey(), newDeviceKey(), newDeviceKey()]
  const code = await createRoom(hostKey)
  const host = await connect(code, hostKey)
  const maya = await connect(code, mayaKey)
  const rob = await connect(code, robKey)
  await host.waitFor(room => room.role === 'host')
  maya.send({ type: 'join', name: 'Maya' })
  await host.waitFor(room => room.players.length === 1)
  rob.send({ type: 'join', name: 'Rob' })

  for (const device of [host, maya, rob]) await device.waitFor(room => room.players.length === 2)
  for (const device of [host, maya, rob]) expect(device.names()).toEqual(['Maya', 'Rob'])

  maya.close()
  await host.waitFor(room => room.players[0]?.connected === 0)
  const returned = await connect(code, mayaKey)
  await returned.waitFor(room => room.role === 'player')
  expect(returned.room()).toMatchObject({ you: host.room()!.players[0]!.id })
  await host.waitFor(room => room.players[0]?.connected === 1)
  for (const device of [host, returned, rob]) device.close()
})

test('a room that slept still knows its devices', async () => {
  const hostKey = newDeviceKey()
  const code = await createRoom(hostKey)
  const host = await connect(code, hostKey)
  const maya = await connect(code, newDeviceKey())
  maya.send({ type: 'join', name: 'Maya' })
  await host.waitFor(room => room.players.length === 1)
  await server.getWorker().evictDurableObject('Room', { name: code, webSockets: 'hibernate' })
  host.send({ type: 'add', name: 'Lee' })
  await maya.waitFor(room => room.players.length === 2)
  expect(maya.room()).toMatchObject({ role: 'player', players: [{ name: 'Maya', connected: 1 }, { name: 'Lee', connected: 0 }] })
  host.close()
  maya.close()
})

test('a player who sends a host action is told no, and nobody’s names change', async () => {
  const hostKey = newDeviceKey()
  const code = await createRoom(hostKey)
  const host = await connect(code, hostKey)
  const player = await connect(code, newDeviceKey())
  player.send({ type: 'join', name: 'Maya' })
  await host.waitFor(room => room.players.length === 1)
  player.send({ type: 'remove', player: host.room()!.players[0]!.id })
  await expect.poll(() => player.received.some(message => message.type === 'problem')).toBe(true)
  expect(host.names()).toEqual(['Maya'])
  host.close()
  player.close()
})

test('a connection does nothing before it says who it is, and can’t become another device later', async () => {
  const hostKey = newDeviceKey()
  const code = await createRoom(hostKey)
  const stranger = await openSocket(code)
  await new Promise(resolve => { stranger.onopen = resolve })
  stranger.send(JSON.stringify({ type: 'join', name: 'Nobody' }))
  const player = await connect(code, newDeviceKey())
  player.send({ type: 'join', name: 'Maya' })
  await player.waitFor(room => room.role === 'player')
  player.send({ type: 'hello', key: hostKey })
  player.send({ type: 'add', name: 'Lee' })
  await expect.poll(() => player.received.some(message => message.type === 'problem')).toBe(true)
  expect(player.room()).toMatchObject({ role: 'player', players: [{ name: 'Maya' }] })
  stranger.close()
  player.close()
})
