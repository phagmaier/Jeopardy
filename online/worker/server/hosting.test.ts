import { afterAll, expect, test } from 'vitest'
import { newDeviceKey } from '../../room/messages.ts'
import { networkOf } from '../network.ts'
import { MOST_TRIES } from '../tryLimit.ts'
import { PASSWORD, startServer } from './testServer.ts'

const { server, createRoom, connect, takeOver } = startServer()

afterAll(() => server.close())

async function startedGame() {
  const [hostKey, mayaKey] = [newDeviceKey(), newDeviceKey()]
  const code = await createRoom(hostKey)
  const host = await connect(code, hostKey)
  const maya = await connect(code, mayaKey)
  maya.send({ type: 'join', name: 'Maya' })
  await host.waitFor(room => room.players.length === 1)
  host.send({ type: 'add', name: 'Rob' })
  host.send({ type: 'start' })
  await maya.waitFor(room => room.hasStarted)
  host.send({ type: 'move', after: 0, move: { type: 'correct', player: 1, score: 400 } })
  await maya.waitFor(room => room.role === 'player' && room.game?.state.scores[1] === 400)
  return { code, hostKey, mayaKey, host, maya }
}

test('another device takes over a dropped host’s game with the password, and the old one no longer runs it', async () => {
  const { code, hostKey, host, maya } = await startedGame()
  const spare = await connect(code, newDeviceKey())
  host.close()
  await maya.waitFor(room => !room.isHostConnected)

  const key = newDeviceKey()
  const refused = await takeOver(code, { password: 'wrong', key })
  expect(refused.status).toBe(403)
  expect((await takeOver(code, { password: PASSWORD, key })).status).toBe(200)
  const laptop = await connect(code, key)
  await maya.waitFor(room => room.isHostConnected)
  await laptop.waitFor(room => room.role === 'host')
  expect(laptop.room()).toMatchObject({ role: 'host', game: { step: 1, state: { scores: [0, 400] } } })

  const returned = await connect(code, hostKey)
  await returned.waitFor(room => room.role === 'visitor')
  returned.send({ type: 'undo', after: 1 })
  await expect.poll(() => returned.received.some(({ type }) => type === 'problem')).toBe(true)
  laptop.send({ type: 'undo', after: 1 })
  await maya.waitFor(room => room.role === 'player' && room.game?.step === 0)
  for (const screen of [maya, spare, laptop, returned]) screen.close()
})

test('a player who takes over gives up their name, sees the host’s screen at once, and the name plays on without a device', async () => {
  const { code, mayaKey, host, maya } = await startedGame()
  expect((await takeOver(code, { password: PASSWORD, key: mayaKey })).status).toBe(200)
  await maya.waitFor(room => room.role === 'host')
  expect(maya.room()).toMatchObject({ players: [{ name: 'Maya', devices: 0 }, { name: 'Rob', devices: 0 }] })
  await host.waitFor(room => room.role === 'visitor')
  for (const screen of [host, maya]) screen.close()
})

test('nobody can take over a game that doesn’t exist', async () => {
  const response = await takeOver('CCCCC', { password: PASSWORD, key: newDeviceKey() })
  expect(response.status).toBe(404)
  expect(await response.json()).toHaveProperty('problem')
})

test('guessing the password is cut off for one network, even with the right password, and not for others', async () => {
  const { code, host, maya } = await startedGame()
  const guess = (password: string, address: string) => takeOver(code, { password, key: newDeviceKey() }, address)
  const guessTogether = Array.from({ length: 30 }, (_, attempt) => guess(`guess ${attempt}`, `2001:db8:1:2::${attempt + 1}`))
  const statuses = (await Promise.all(guessTogether)).map(({ status }) => status)
  expect(statuses.filter(status => status === 403)).toHaveLength(MOST_TRIES)
  expect(statuses.filter(status => status === 429)).toHaveLength(30 - MOST_TRIES)
  await server.getWorker().evictDurableObject('PasswordTries', { name: networkOf('2001:db8:1:2::1') })
  expect((await guess(PASSWORD, '2001:db8:1:2:9:9:9:9')).status).toBe(429)
  expect((await guess(PASSWORD, '2001:db8:1:3::1')).status).toBe(200)
  for (const screen of [host, maya]) screen.close()
})
