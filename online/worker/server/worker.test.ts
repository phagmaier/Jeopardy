import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { afterAll, expect, test } from 'vitest'
import { cluePlace } from '../../../src/bank/cluePlace.ts'
import { type BankGame, gameFolder } from '../../../src/bank/format.ts'
import type { Move } from '../../../src/game/game.ts'
import type { GameView } from '../../../src/game/view.ts'
import { type ClientMessage, NO_ROOM_CLOSE_CODE, newDeviceKey } from '../../room/messages.ts'
import type { HostRoomView, RoomView } from '../../room/room.ts'
import { type Secret, createScreenRecord, entrySecrets, secretsOf } from '../disclosures.ts'
import { BANK, PASSWORD, SAMPLE_GAME, bankNumbers, startServer } from './testServer.ts'

const { server, requestRoom, createRoom, openSocket, connect } = startServer()

afterAll(() => server.close())

test.each([
  ['a wrong password', { password: 'correct', gameNumber: SAMPLE_GAME, key: newDeviceKey() }, 403],
  ['no password', { gameNumber: SAMPLE_GAME, key: newDeviceKey() }, 403],
  ['a game the bank doesn’t have', { password: PASSWORD, gameNumber: 99, key: newDeviceKey() }, 400],
  ['a malformed device key', { password: PASSWORD, gameNumber: SAMPLE_GAME, key: 'x' }, 400],
  ['something other than JSON', '{', 403],
])('creating a room with %s is refused', async (_, body, status) => {
  const response = await requestRoom(body)
  expect(response.status).toBe(status)
  expect(await response.json()).not.toHaveProperty('code')
})

test('nobody can host on a site without a host password', async () => {
  const unconfigured = startServer({ password: '' })
  try {
    const response = await unconfigured.requestRoom({ password: '', gameNumber: SAMPLE_GAME, key: newDeviceKey() })
    expect(response.status).toBe(500)
    expect(await response.json()).not.toHaveProperty('code')
  } finally {
    await unconfigured.server.close()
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
  player.send({ type: 'hello', key: hostKey, isBoard: false, page: newDeviceKey(), attempt: 1 })
  player.send({ type: 'add', name: 'Lee' })
  await expect.poll(() => player.received.some(message => message.type === 'problem')).toBe(true)
  expect(player.room()).toMatchObject({ role: 'player', players: [{ name: 'Maya' }] })
  stranger.close()
  player.close()
})

const readGame = (number: number): BankGame => JSON.parse(readFileSync(join(BANK, gameFolder(number), 'game.json'), 'utf8'))

const gameOn = (room: RoomView): GameView | null => ('game' in room ? room.game : null)
const revisionIn = (room: RoomView) => (room.role === 'host' ? room.revision : 0)

const CLOCK_MARGIN_MS = 50
const PAPER_PLAYER = 1
const PLAYER_ENTRY = { player: 0, place: 'the player’s final', bet: 5003, draft: 'Plonkif', answer: 'Plonkifer' }
const RIVAL_ENTRY = { player: 2, place: 'the rival’s final', bet: 3571, draft: 'Grumbletw', answer: 'Grumbletwist' }
const ENTRIES = [PLAYER_ENTRY, RIVAL_ENTRY]

async function startRecordedGame(isHostPlaying: boolean) {
  const game = readGame(SAMPLE_GAME)
  const secrets = [...secretsOf(game), ...ENTRIES.flatMap(entrySecrets)]
  const hostKey = newDeviceKey()
  const code = await createRoom(hostKey)
  const join = async (key: string, isBoard = false) => {
    const record = createScreenRecord(secrets)
    return { ...(await connect(code, key, { isBoard, onMessage: record.record })), ...record }
  }
  const host = await join(hostKey)
  const player = await join(newDeviceKey())
  const rival = await join(newDeviceKey())
  const board = await join(hostKey, true)
  const visitor = await join(newDeviceKey())
  const screens = { host, player, rival, board, visitor }
  const gameScreens = [host, player, rival, board]

  const checkNothingEarly = () => {
    for (const [name, screen] of Object.entries(screens)) expect(screen.takeEarly(), `sent early to the ${name}`).toEqual([])
  }
  const open = async (action: ClientMessage, isReady: (room: RoomView) => boolean) => {
    host.send(action)
    await Promise.all(Object.values(screens).map(screen => screen.waitFor(isReady)))
  }
  player.send({ type: 'join', name: 'Qwrtz' })
  await host.waitFor(room => room.players.length === 1)
  await open({ type: 'add', name: 'Zxcvb' }, room => room.players.length === 2)
  rival.send({ type: 'join', name: 'Vbnmk' })
  await host.waitFor(room => room.players.length === 3)
  host.send({ type: 'host-playing', isHostPlaying })
  gameScreens.forEach(screen => screen.allow('board 1', 'title'))
  await open({ type: 'start' }, room => room.hasStarted)

  const view = () => gameOn(host.room()!)!
  const takesStep = async (act: () => void) => {
    const next = view().step + 1
    act()
    await Promise.all(gameScreens.map(screen => screen.waitFor(room => gameOn(room)?.step === next)))
  }
  const move = (next: Move) => takesStep(() => host.send({ type: 'move', after: revisionIn(host.room()!), move: next }))
  const buzz = async () => {
    const { category, row, buzzersOpenAt } = view().state.open!
    await wait(buzzersOpenAt! + CLOCK_MARGIN_MS - Date.now())
    return takesStep(() => player.send({ type: 'buzz', category, row }))
  }
  const pick = (category: number, row: number) => {
    const isPlayerPicking = isHostPlaying && view().state.picker === PLAYER_ENTRY.player
    if (!isPlayerPicking) return move({ type: 'open', category, row })
    return takesStep(() => player.send({ type: 'pick', category, row }))
  }
  const betOnDailyDouble = (amount: number) => {
    const { category, row, dailyDouble } = view().state.open!
    if (dailyDouble!.player === PAPER_PLAYER) return move({ type: 'bet', amount })
    return takesStep(() => player.send({ type: 'daily-double-bet', category, row, amount }))
  }
  const showEntry = () => takesStep(() => host.send({ type: 'show-entry', after: revisionIn(host.room()!) }))
  const allow = (place: string, ...kinds: Secret['kind'][]) => gameScreens.forEach(screen => screen.allow(place, ...kinds))
  const showClue = (place: string) => {
    allow(place, 'clue')
    if (!isHostPlaying) host.allow(place, 'answer', 'source')
  }
  const showAnswer = (place: string) => {
    allow(place, 'answer', 'credit')
    host.allow(place, 'source')
  }
  const close = () => Object.values(screens).forEach(screen => screen.close())
  return { game, secrets, screens, gameScreens, view, move, pick, buzz, betOnDailyDouble, showEntry, allow, showClue, showAnswer, checkNothingEarly, close }
}

type RecordedGame = Awaited<ReturnType<typeof startRecordedGame>>

async function playFinal({ screens, view, move, showEntry, allow, showClue, showAnswer, checkNothingEarly }: RecordedGame) {
  const { host, player, rival } = screens
  const devices = [{ ...PLAYER_ENTRY, screen: player }, { ...RIVAL_ENTRY, screen: rival }]
  const hostSees = (isReady: (entry: HostRoomView['finalEntries'][number]) => boolean) =>
    host.waitFor(room => room.role === 'host' && ENTRIES.every(entry => isReady(room.finalEntries[entry.player]!)))

  await move({ type: 'correct', player: RIVAL_ENTRY.player, score: 9000 })
  for (const { screen, place, bet } of devices) {
    screen.allow(place, 'bet')
    screen.send({ type: 'final-bet', amount: bet })
  }
  await hostSees(({ hasBet }) => hasBet)
  await move({ type: 'final' })
  showClue('final clue')
  checkNothingEarly()

  for (const { screen, place, draft, answer } of devices) {
    screen.allow(place, 'written answer')
    screen.send({ type: 'final-answer', text: draft, isDone: false, edit: 1 })
    screen.send({ type: 'final-answer', text: answer, isDone: true, edit: 2 })
  }
  await hostSees(({ isAnswerDone }) => isAnswerDone)
  await move({ type: 'show' })
  showAnswer('final clue')
  checkNothingEarly()

  for (const _ of view().players) {
    const { order } = view().state.final as { order: number[] }
    const entry = ENTRIES.find(({ player }) => player === order[0])
    if (entry) allow(entry.place, 'bet', 'written answer')
    await (entry ? showEntry() : move({ type: 'bet', amount: 0 }))
    expect(view().state.final).toMatchObject({ bet: entry?.bet ?? 0 })
    expect(view().writtenAnswer).toBe(entry?.answer ?? null)
    checkNothingEarly()
    await move({ type: 'right', player: order[0]! })
    checkNothingEarly()
  }
}

async function playClue(played: RecordedGame, isHostPlaying: boolean, place: string, category: number, row: number) {
  const { view, move, pick, buzz, betOnDailyDouble, gameScreens, showClue, showAnswer, checkNothingEarly } = played
  gameScreens.forEach(screen => screen.allowPosition(category, row))
  await pick(category, row)
  const { dailyDouble } = view().state.open!
  if (dailyDouble) {
    checkNothingEarly()
    await betOnDailyDouble(5)
  }
  showClue(place)
  checkNothingEarly()
  if (!dailyDouble) {
    const isLockedByHand = isHostPlaying && (category > 0 || row > 0)
    await (isLockedByHand ? move({ type: 'lock', player: 0 }) : buzz())
    if (isHostPlaying) {
      await move({ type: 'lock', player: 1 })
      await move({ type: 'next-speaker' })
    }
    checkNothingEarly()
  }
  if (isHostPlaying) {
    await move({ type: 'show' })
    showAnswer(place)
  }
  const isFirstRight = row % 2 === 0
  if (!dailyDouble && !isFirstRight) await move({ type: 'wrong', player: 0 })
  checkNothingEarly()
  await move({ type: 'right', player: dailyDouble?.player ?? (isFirstRight ? 0 : 1) })
  showAnswer(place)
  checkNothingEarly()
  return dailyDouble !== null
}

test.each([
  ['only running the game', false],
  ['playing too', true],
])('with the host %s, a full game sends nothing to any screen early', async (_, isHostPlaying) => {
  const played = await startRecordedGame(isHostPlaying)
  const { game, secrets, screens, gameScreens, view, move, allow, checkNothingEarly, close } = played
  checkNothingEarly()
  let dailyDoubles = 0
  for (const [board, categories] of game.boards.entries()) {
    for (const [category, { clues }] of categories.entries()) {
      for (const row of clues.keys()) {
        const isDailyDouble = await playClue(played, isHostPlaying, cluePlace(board, category, row), category, row)
        if (isDailyDouble) dailyDoubles += 1
        const isLast = category === categories.length - 1 && row === clues.length - 1
        if (isLast) allow(board === 0 ? 'board 2' : 'final clue', 'title')
        if (isLast && board === 0) gameScreens.forEach(screen => screen.startNextBoard())
        await move({ type: 'close' })
        checkNothingEarly()
      }
    }
  }
  expect(dailyDoubles).toBe(3)

  expect(view().awards).toEqual([])
  await playFinal(played)
  expect(view().state.final).toMatchObject({ phase: 'result', skipped: false })
  for (const screen of gameScreens) {
    expect(gameOn(screen.room()!)!.awards).toContainEqual(expect.objectContaining({ kind: 'fastest-buzz', players: [PLAYER_ENTRY.player] }))
  }

  const placesWith = (kind: Secret['kind']) => secrets.filter(secret => secret.kind === kind && secret.texts.length).map(({ place }) => place)
  for (const screen of gameScreens) {
    for (const kind of ['title', 'clue', 'answer', 'credit', 'written answer'] as const) expect(screen.placesReceived(kind)).toEqual(placesWith(kind))
  }
  expect(screens.host.placesReceived('source')).toEqual(placesWith('source'))
  close()
}, 60_000)

test('when two devices buzz together, every screen names the same one', async () => {
  const [hostKey, mayaKey, robKey] = [newDeviceKey(), newDeviceKey(), newDeviceKey()]
  const code = await createRoom(hostKey)
  const host = await connect(code, hostKey)
  const maya = await connect(code, mayaKey)
  const rob = await connect(code, robKey)
  const board = await connect(code, hostKey, { isBoard: true })
  const screens = [host, maya, rob, board]
  maya.send({ type: 'join', name: 'Maya' })
  await host.waitFor(room => room.players.length === 1)
  rob.send({ type: 'join', name: 'Rob' })
  await host.waitFor(room => room.players.length === 2)
  host.send({ type: 'start' })

  const stepIs = (step: number) => Promise.all(screens.map(screen => screen.waitFor(room => gameOn(room)?.step === step)))
  const openClueOn = ({ room }: typeof host) => gameOn(room()!)!.state.open!
  let step = 0
  const move = async (next: Move) => {
    host.send({ type: 'move', after: revisionIn(host.room()!), move: next })
    step += 1
    await stepIs(step)
  }
  await stepIs(0)
  for (const [round, pair] of [[maya, rob], [rob, maya], [maya, rob]].entries()) {
    const position = { category: round, row: 0 }
    await move({ type: 'open', ...position })
    for (const device of pair) device.send({ type: 'buzz', ...position })
    step += 1
    await stepIs(step)
    const winner = openClueOn(host).buzzed!
    expect([0, 1]).toContain(winner)
    for (const screen of screens) expect(openClueOn(screen).buzzed).toBe(winner)
    await move({ type: 'right', player: winner })
    await move({ type: 'close' })
  }
  for (const device of [maya, rob]) expect(device.received.filter(({ type }) => type === 'problem')).toEqual([])
  for (const screen of screens) screen.close()
})

test('the server holds the answer back during the countdown, then sends it to every screen unasked', async () => {
  const COUNTDOWN_SECONDS = 1
  const timed = startServer({ answerCountdownSeconds: COUNTDOWN_SECONDS })
  try {
    const [hostKey, mayaKey] = [newDeviceKey(), newDeviceKey()]
    const code = await timed.createRoom(hostKey)
    const host = await timed.connect(code, hostKey)
    const maya = await timed.connect(code, mayaKey)
    const board = await timed.connect(code, hostKey, { isBoard: true })
    maya.send({ type: 'join', name: 'Maya' })
    host.send({ type: 'add', name: 'Rob' })
    await host.waitFor(room => room.players.length === 2)
    host.send({ type: 'host-playing', isHostPlaying: true })
    host.send({ type: 'start' })
    host.send({ type: 'move', after: 0, move: { type: 'open', category: 0, row: 0 } })
    await host.waitFor(room => gameOn(room)?.step === 1)
    host.send({ type: 'move', after: 1, move: { type: 'lock', player: 0 } })
    await host.waitFor(room => gameOn(room)?.step === 2)
    const shownAt = Date.now()
    host.send({ type: 'move', after: 2, move: { type: 'show' } })

    const screens = [host, maya, board]
    const answerOn = (room: RoomView) => gameOn(room)?.clue?.content?.answer ?? null
    await Promise.all(screens.map(screen => screen.waitFor(room => gameOn(room)?.isAnswerComing === true)))
    const returned = await timed.connect(code, mayaKey)
    await returned.waitFor(room => gameOn(room)?.isAnswerComing === true)
    for (const screen of [...screens, returned]) expect(answerOn(screen.room()!)).toBeNull()

    await Promise.all([...screens, returned].map(screen => screen.waitFor(room => answerOn(room) !== null)))
    expect(Date.now() - shownAt).toBeGreaterThanOrEqual(COUNTDOWN_SECONDS * 1000)
    for (const screen of [...screens, returned]) {
      screen.close()
      expect(gameOn(screen.room()!)).toMatchObject({ step: 3, isAnswerComing: false })
    }
  } finally {
    await timed.server.close()
  }
})

test('a picture is served only while its clue is on show', async () => {
  const played = await startRecordedGame(true)
  const { game, view, move, close } = played
  const [firstBoard, secondBoard] = game.boards.map(categories =>
    categories.flatMap(({ clues }, category) =>
      clues.flatMap(({ picture }, row) => (picture ? [{ category, row, file: picture.file }] : [])),
    ),
  )
  const [shown] = firstBoard!
  const [unopened] = secondBoard!
  await move({ type: 'open', category: shown!.category, row: shown!.row })
  if (view().state.open!.dailyDouble) await move({ type: 'bet', amount: 5 })
  const url = view().clue!.content!.picture!.url

  const response = await server.fetch(url)
  expect(response.headers.get('Content-Type')).toBe(shown!.file.endsWith('.png') ? 'image/png' : 'image/jpeg')
  const file = readFileSync(join(BANK, gameFolder(SAMPLE_GAME), shown!.file))
  expect(Buffer.from(await response.arrayBuffer()).equals(file)).toBe(true)
  expect((await server.fetch(url.replace(shown!.file, unopened!.file))).status).toBe(404)

  await move({ type: 'show' })
  if (view().state.open!.dailyDouble) await move({ type: 'right', player: 0 })
  await move({ type: 'close' })
  expect((await server.fetch(url)).status).toBe(404)
  close()
})

test('a board opened in the host’s browser can’t run the game', async () => {
  const hostKey = newDeviceKey()
  const code = await createRoom(hostKey)
  const board = await connect(code, hostKey, { isBoard: true })
  await board.waitFor(room => room.role === 'board')
  board.send({ type: 'add', name: 'Lee' })
  await expect.poll(() => board.received.some(message => message.type === 'problem')).toBe(true)
  expect(board.names()).toEqual([])
  board.close()
})

const BUILD = join(import.meta.dirname, '../../.cloudflare/output/v1/workers/default')
const filesIn = (folder: string) =>
  readdirSync(join(BUILD, folder), { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => ({ name: entry.name, content: readFileSync(join(entry.parentPath, entry.name)) }))

const RECOGNIZABLE_LENGTH = 3
const PICTURE_NAME = /\.(jpg|jpeg|png|webp)$/

const lettersOf = (text: string) =>
  text
    .replace(/\\u\{?([0-9a-f]{4,5})\}?/gi, (_, digits: string) => String.fromCodePoint(parseInt(digits, 16)))
    .replace(/[^\p{L}\p{N}]/gu, '')

function bankContentIn(folder: string) {
  const files = filesIn(folder)
  const contents = files.map(({ content }) => content.toString('utf8'))
  const letters = contents.map(lettersOf)
  const games = bankNumbers.map(readGame)
  const secrets = games
    .flatMap(game => secretsOf(game).map(secret => ({ ...secret, place: `game ${game.number}, ${secret.place}` })))
    .filter(({ kind, texts }) => kind === 'clue' || kind === 'source' || (kind === 'answer' && texts[0]!.length >= RECOGNIZABLE_LENGTH))
  const pictures = readdirSync(BANK, { recursive: true, withFileTypes: true })
    .filter(entry => PICTURE_NAME.test(entry.name))
    .map(entry => join(entry.parentPath, entry.name))
  const isPresent = ({ kind, texts }: Secret) => {
    if (kind === 'clue') return letters.some(text => text.includes(lettersOf(texts[0]!)))
    if (kind === 'source') return contents.some(text => text.includes(texts[0]!))
    return contents.some(text => ['"', "'", '`'].some(quote => text.includes(quote + texts[0] + quote)))
  }
  const isPicturePresent = (path: string) => {
    const picture = readFileSync(path)
    const middle = Math.floor(picture.length / 6) * 3
    const encoded = picture.subarray(middle, middle + 60).toString('base64')
    return files.some(({ content }) => content.equals(picture)) || contents.some(text => text.includes(encoded))
  }
  const describe = ({ place, kind }: Secret) => `${place}: ${kind}`
  return {
    texts: secrets.filter(isPresent).map(describe),
    pictures: pictures.filter(isPicturePresent),
    missingTexts: secrets.filter(secret => !isPresent(secret)).map(describe),
    missingPictures: pictures.filter(path => !isPicturePresent(path)),
  }
}

test('the public files hold nothing from the clue bank, and the Worker holds all of it', () => {
  expect(bankContentIn('assets')).toMatchObject({ texts: [], pictures: [] })
  const inWorker = bankContentIn('bundle')
  expect(inWorker).toMatchObject({ missingTexts: [], missingPictures: [] })
  expect(inWorker.pictures).not.toEqual([])
}, 30_000)
