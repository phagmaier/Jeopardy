import { afterAll, expect, test } from 'vitest'
import { NO_ROOM_CLOSE_CODE, newDeviceKey } from '../../room/messages.ts'
import { startServer } from './testServer.ts'

const LIFETIME_SECONDS = 2

const patient = startServer({ silenceLimitSeconds: 1 })
const shortLived = startServer({ silenceLimitSeconds: 0.5, unusedRoomSeconds: LIFETIME_SECONDS })

afterAll(() => Promise.all([patient.server.close(), shortLived.server.close()]))

const repeat = (act: () => void, every: number) => {
  const timer = setInterval(act, every)
  return () => clearInterval(timer)
}
const passes = (ms: number) => new Promise(resolve => { setTimeout(resolve, ms) })

test.concurrent('a phone that goes silent shows as disconnected without its connection closing, until it is heard again', async () => {
  const hostKey = newDeviceKey()
  const code = await patient.createRoom(hostKey)
  const host = await patient.connect(code, hostKey)
  const maya = await patient.connect(code, newDeviceKey())
  const stops = [host, maya].map(screen => repeat(screen.ping, 200))
  maya.send({ type: 'join', name: 'Maya' })
  await host.waitFor(room => room.players[0]?.connected === 1)

  stops[1]!()
  await host.waitFor(room => room.players[0]?.connected === 0)
  expect(host.room()).toMatchObject({ isHostConnected: true })
  repeat(maya.ping, 200)
  await host.waitFor(room => room.players[0]?.connected === 1)
  host.close()
  maya.close()
}, 15_000)

const closeCodeOf = async (code: string) => {
  const socket = await shortLived.openSocket(code)
  return new Promise<number>(resolve => { socket.onclose = event => resolve(event.code) })
}

test.concurrent('a room everyone has left is deleted too', async () => {
  const hostKey = newDeviceKey()
  const code = await shortLived.createRoom(hostKey)
  const host = await shortLived.connect(code, hostKey)
  await host.waitFor(room => room.role === 'host')
  host.close()
  await passes(LIFETIME_SECONDS * 1000 + 1000)
  expect(await closeCodeOf(code)).toBe(NO_ROOM_CLOSE_CODE)
}, 15_000)

test.concurrent('a room stays while it is used, and is deleted once nobody has used it for its lifetime', async () => {
  const hostKey = newDeviceKey()
  const code = await shortLived.createRoom(hostKey)
  const host = await shortLived.connect(code, hostKey)
  await host.waitFor(room => room.role === 'host')
  for (const name of ['Maya', 'Rob', 'Lee']) {
    await passes((LIFETIME_SECONDS * 1000) / 2)
    host.send({ type: 'add', name })
    await host.waitFor(room => room.players.some(player => player.name === name))
  }

  repeat(host.ping, 200)
  expect(await host.closed).toBe(NO_ROOM_CLOSE_CODE)
  expect(await closeCodeOf(code)).toBe(NO_ROOM_CLOSE_CODE)
}, 15_000)
