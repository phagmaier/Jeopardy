import { afterAll, expect, test } from 'vitest'
import { CATEGORY_COUNT, type Move, ROW_COUNT } from '../../../src/game/game.ts'
import { type ClientMessage, newDeviceKey } from '../../room/messages.ts'
import type { RoomView } from '../../room/room.ts'
import { type Screen, startServer, untilBuzzersOpen } from './testServer.ts'

const { server, createRoom, connect } = startServer()

afterAll(() => server.close())

const WAIT = { timeout: 5000, interval: 5 }
const gameOn = (room: RoomView | undefined) => (room && 'game' in room ? room.game : null)

async function startRoom() {
  const keys = { host: newDeviceKey(), maya: newDeviceKey(), rob: newDeviceKey() }
  const code = await createRoom(keys.host)
  const devices = {
    host: { key: keys.host, isBoard: false },
    maya: { key: keys.maya, isBoard: false },
    rob: { key: keys.rob, isBoard: false },
    board: { key: keys.host, isBoard: true },
  }
  type Name = keyof typeof devices
  const names = Object.keys(devices) as Name[]
  const open = (name: Name) => connect(code, devices[name].key, devices[name])
  const screens: Record<Name, Screen> = {
    host: await open('host'), maya: await open('maya'), rob: await open('rob'), board: await open('board'),
  }
  screens.maya.send({ type: 'join', name: 'Maya' })
  await screens.host.waitFor(room => room.players.length === 1)
  screens.rob.send({ type: 'join', name: 'Rob' })
  await screens.host.waitFor(room => room.players.length === 2)

  const views = () => names.map(name => screens[name].room())
  const lastSentAt = (name: Name) => screens[name].received.findLast(message => message.type === 'room')?.sentAt
  const haveAllCaughtUp = () => {
    const sentAt = lastSentAt('host')
    return sentAt !== undefined && names.every(name => lastSentAt(name) === sentAt)
  }
  const settled = async () => {
    await expect.poll(haveAllCaughtUp, WAIT).toBe(true)
    const room = screens.host.room()
    return room?.role === 'host' ? room.revision : -1
  }
  const hostTakes = async (move: Move) => {
    const after = await settled()
    const step = gameOn(screens.host.room())!.step
    screens.host.send({ type: 'move', after, move })
    await Promise.all(names.map(name => screens[name].waitFor(room => gameOn(room)?.step === step + 1)))
  }
  const send = async (name: Name, message: ClientMessage, isDone: (room: RoomView) => boolean) => {
    screens[name].send(message)
    await screens.host.waitFor(isDone)
    await settled()
  }
  const checkEveryDeviceReturns = async (phase: string) => {
    await settled()
    const before = views()
    for (const name of names) {
      const others = names.filter(other => other !== name)
      const isGone = (room: RoomView) => {
        if (name === 'host') return !room.isHostConnected
        return room.players.find(player => player.name.toLowerCase() === name)?.connected === 0
      }
      screens[name].close()
      if (name !== 'board') await Promise.all(others.map(other => screens[other].waitFor(isGone)))
      screens[name] = await open(name)
      await expect.poll(views, { ...WAIT, message: `${phase}: after the ${name} came back` }).toEqual(before)
    }
    await server.getWorker().evictDurableObject('Room', { name: code, webSockets: 'close' })
    await Promise.all(names.map(async name => { screens[name] = await open(name) }))
    await expect.poll(views, { ...WAIT, message: `${phase}: after the server restarted` }).toEqual(before)
  }
  const close = () => names.forEach(name => screens[name].close())
  return { code, keys, screens, hostTakes, send, checkEveryDeviceReturns, close }
}

test('in every phase, each device that drops gets its screen back, and so does everyone when the server restarts', async () => {
  const { screens, hostTakes, send, checkEveryDeviceReturns, close } = await startRoom()
  const state = () => gameOn(screens.host.room())!.state
  await checkEveryDeviceReturns('lobby')
  await send('host', { type: 'start' }, room => room.hasStarted)
  await checkEveryDeviceReturns('picking a clue')

  let hasCheckedClue = false
  let hasCheckedDailyDouble = false
  for (let clue = 0; clue < 2 * CATEGORY_COUNT * ROW_COUNT; clue++) {
    const position = { category: Math.floor(clue / ROW_COUNT) % CATEGORY_COUNT, row: clue % ROW_COUNT }
    await hostTakes({ type: 'open', ...position })
    const { dailyDouble } = state().open!
    if (dailyDouble && !hasCheckedDailyDouble) {
      hasCheckedDailyDouble = true
      await checkEveryDeviceReturns('betting on a Daily Double')
      await hostTakes({ type: 'bet', amount: 50 })
      await checkEveryDeviceReturns('answering a Daily Double')
      await hostTakes({ type: 'right', player: dailyDouble.player })
    } else if (dailyDouble) {
      await hostTakes({ type: 'bet', amount: 5 })
      await hostTakes({ type: 'right', player: dailyDouble.player })
    } else if (!hasCheckedClue) {
      hasCheckedClue = true
      await checkEveryDeviceReturns('waiting for a buzz')
      await untilBuzzersOpen(state().open!)
      await send('rob', { type: 'buzz', ...position }, room => gameOn(room)?.state.open?.buzzed === 1)
      await checkEveryDeviceReturns('answering')
      await hostTakes({ type: 'right', player: 1 })
      await checkEveryDeviceReturns('answer shown')
    } else {
      await hostTakes({ type: 'nobody' })
    }
    await hostTakes({ type: 'close' })
  }
  expect([hasCheckedClue, hasCheckedDailyDouble]).toEqual([true, true])

  await hostTakes({ type: 'correct', player: 0, score: 3000 })
  await send('maya', { type: 'final-bet', amount: 700 }, room => room.role === 'host' && room.finalEntries[0]!.hasBet)
  await checkEveryDeviceReturns('betting on the final clue')
  await hostTakes({ type: 'final' })
  await send('maya', { type: 'final-answer', text: 'Half an ans', isDone: true, edit: 1 }, room => room.role === 'host' && room.finalEntries[0]!.isAnswerDone)
  await checkEveryDeviceReturns('writing a final answer')
  await hostTakes({ type: 'show' })
  await checkEveryDeviceReturns('marking the final clue')
  while (state().final?.phase === 'marking') {
    const { order } = state().final as { order: number[] }
    await hostTakes({ type: 'bet', amount: 0 })
    await checkEveryDeviceReturns(`scoring name ${order[0]}`)
    await hostTakes({ type: 'wrong', player: order[0]! })
  }
  await checkEveryDeviceReturns('result')
  close()
}, 60_000)

test('when a page reconnects, its earlier connection is closed and can no longer act', async () => {
  const { code, screens, close } = await startRoom()
  const [key, page] = [newDeviceKey(), newDeviceKey()]
  const stalled = await connect(code, key, { page })
  await stalled.waitFor(room => room.role === 'visitor')
  const otherTab = await connect(code, key)
  const returned = await connect(code, key, { page, attempt: 3 })
  await returned.waitFor(room => room.role === 'visitor')
  await stalled.closed
  const late = await connect(code, key, { page, attempt: 2 })
  await late.closed
  expect(late.received).toEqual([])
  returned.send({ type: 'join', name: 'Lee' })
  await otherTab.waitFor(room => room.role === 'player')
  await expect.poll(screens.host.names).toEqual(['Maya', 'Rob', 'Lee'])
  for (const screen of [otherTab, returned]) screen.close()
  close()
})
