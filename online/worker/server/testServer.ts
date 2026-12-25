import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { createTestServer } from '@cloudflare/test-server'
import { bindings } from 'cf/config'
import type { OpenClue } from '../../../src/game/game.ts'
import { type ClientMessage, PING, type ServerMessage, newDeviceKey } from '../../room/messages.ts'
import type { RoomView } from '../../room/room.ts'

export const PASSWORD = 'correct horse'
export const BANK = join(import.meta.dirname, '../../../bank')
export const bankNumbers = readdirSync(BANK).map(folder => Number(folder.replace('game-', ''))).sort((one, other) => one - other)
export const SAMPLE_GAME = bankNumbers[0]!

const CLOCK_MARGIN_MS = 50
export const untilBuzzersOpen = ({ buzzersOpenAt }: OpenClue) => wait(buzzersOpenAt! + CLOCK_MARGIN_MS - Date.now())

type Settings = { password?: string; silenceLimitSeconds?: number; unusedRoomSeconds?: number }
type HostBody = { password?: string; gameNumber?: number; key?: string }

let addressesUsed = 0
const freshAddress = () => `192.0.2.${(addressesUsed += 1)}`

export function startServer({ password = PASSWORD, silenceLimitSeconds, unusedRoomSeconds }: Settings = {}) {
  const envOverrides = {
    HOST_PASSWORD: bindings.text(password),
    ...(silenceLimitSeconds && { SILENCE_LIMIT_SECONDS: bindings.text(String(silenceLimitSeconds)) }),
    ...(unusedRoomSeconds && { UNUSED_ROOM_SECONDS: bindings.text(String(unusedRoomSeconds)) }),
  }
  const server = createTestServer({ workers: [{ projectDir: 'online', envOverrides }] })

  const post = async (path: string, body: HostBody | string, address = freshAddress()) => {
    await server.listen()
    return server.fetch(path, {
      method: 'POST',
      headers: { 'CF-Connecting-IP': address },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  }
  const requestRoom = (body: HostBody | string, address?: string) => post('/api/rooms', body, address)
  const takeOver = (code: string, body: HostBody, address?: string) => post(`/api/rooms/${code}/host`, body, address)

  async function createRoom(key: string): Promise<string> {
    const response = await requestRoom({ password: PASSWORD, gameNumber: SAMPLE_GAME, key })
    if (response.status !== 201) throw new Error(`Creating a room answered ${response.status}`)
    return ((await response.json()) as { code: string }).code
  }

  async function openSocket(code: string) {
    const { url } = await server.listen()
    return new WebSocket(new URL(`/api/rooms/${code}/connect`, url).href.replace('http', 'ws'))
  }

  async function connect(code: string, key: string, { isBoard = false, page = newDeviceKey(), attempt = 1, onMessage = (_text: string) => {} } = {}) {
    const socket = await openSocket(code)
    const received: ServerMessage[] = []
    const send = (message: ClientMessage) => socket.send(JSON.stringify(message))
    let noteMessage = () => {}
    socket.onmessage = ({ data }) => {
      onMessage(String(data))
      received.push(JSON.parse(String(data)))
      noteMessage()
    }
    const closed = new Promise<number>(resolve => { socket.onclose = ({ code: reason }) => resolve(reason) })
    await new Promise(resolve => { socket.onopen = resolve })
    send({ type: 'hello', key, isBoard, page, attempt })
    const room = () => received.findLast(message => message.type === 'room')?.room
    return {
      send,
      received,
      closed,
      ping: () => socket.send(PING),
      close: () => socket.close(),
      waitFor: (isReady: (room: RoomView) => boolean) =>
        new Promise<void>(resolve => {
          noteMessage = () => {
            const latest = room()
            if (latest && isReady(latest)) resolve()
          }
          noteMessage()
        }),
      names: () => room()?.players.map(({ name }) => name),
      room,
    }
  }

  return { server, requestRoom, takeOver, createRoom, openSocket, connect }
}

export type Screen = Awaited<ReturnType<ReturnType<typeof startServer>['connect']>>
