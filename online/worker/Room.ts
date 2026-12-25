import { DurableObject } from 'cloudflare:workers'
import { stateOf } from '../../src/game/game.ts'
import { pictureOnShow } from '../../src/game/view.ts'
import { type Hello, NO_ROOM_CLOSE_CODE, PING, PONG, type ServerMessage, parseClientMessage } from '../room/messages.ts'
import { type RoomState, type Viewer, applyAction, changeHost, newRoom, resumeRoom, viewFor } from '../room/room.ts'
import { bankGame, gameNumbers, pictureResponse } from './bank.ts'

const ROOM = 'room'
const LAST_USED = 'last-used'
const SHORTEST_CHECK_GAP_MS = 500

type Device = Viewer & { page: string; attempt: number; heardAt: number; isSilent: boolean }

const send = (socket: WebSocket, message: ServerMessage) => socket.send(JSON.stringify(message))
const deviceOn = (socket: WebSocket): Device | null => socket.deserializeAttachment()

export class Room extends DurableObject<Cloudflare.Env> {
  private answerTimer: ReturnType<typeof setTimeout> | null = null

  constructor(context: DurableObjectState, env: Cloudflare.Env) {
    super(context, env)
    context.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG))
  }

  async create(hostKey: string, gameNumber: number): Promise<boolean> {
    if (this.load()) return false
    this.save(newRoom(hostKey, gameNumber))
    this.noteUse()
    await this.ctx.storage.setAlarm(this.unusedAt())
    return true
  }

  changeHost(key: string): boolean {
    const room = this.load()
    if (!room) return false
    const changed = changeHost(room, key)
    this.save(changed)
    this.noteUse()
    this.announce(changed)
    return true
  }

  override fetch(request: Request): Response | Promise<Response> {
    return request.headers.get('Upgrade') === 'websocket' ? this.openSocket() : this.picture(new URL(request.url).pathname)
  }

  override async webSocketMessage(socket: WebSocket, text: string | ArrayBuffer) {
    const room = this.load()
    if (!room) return
    const message = typeof text === 'string' ? parseClientMessage(text) : null
    const device = deviceOn(socket)
    if (message?.type === 'hello') {
      if (device) return
      if (!this.welcome(socket, message)) return
      this.announce(room)
      return this.checkDevicesSoon()
    }
    if (!message || !device) return
    this.noteUse()
    socket.serializeAttachment({ ...device, heardAt: Date.now(), isSilent: false } satisfies Device)
    if (device.isBoard) return send(socket, { type: 'problem', problem: 'The board only shows the game.' })
    const result = applyAction(room, device.key, message, {
      now: Date.now(),
      gameNumbers,
      connectedKeys: this.connectedKeys(),
      answerCountdownSeconds: Number(this.env.ANSWER_COUNTDOWN_SECONDS),
    })
    if ('problem' in result) send(socket, { type: 'problem', problem: result.problem })
    const latest = 'problem' in result ? room : result
    if (latest !== room) this.save(latest)
    if (latest !== room || device.isSilent) this.announce(latest)
  }

  override webSocketClose(socket: WebSocket) {
    socket.close()
    this.announceLatest()
  }

  override webSocketError() {
    this.announceLatest()
  }

  override async alarm() {
    const room = this.load()
    if (!room) return
    if (Date.now() >= this.unusedAt()) return this.deleteRoom()
    if (this.noteSilences()) this.announce(room)
    await this.ctx.storage.setAlarm(this.devices().length ? this.nextCheckAt() : this.unusedAt())
  }

  private openSocket(): Response {
    const { 0: client, 1: server } = new WebSocketPair()
    if (this.load()) {
      this.ctx.acceptWebSocket(server)
    } else {
      server.accept()
      server.close(NO_ROOM_CLOSE_CODE)
    }
    return new Response(null, { status: 101, webSocket: client })
  }

  private welcome(socket: WebSocket, { key, isBoard, page, attempt }: Hello): boolean {
    const fromSamePage = this.devices().filter(({ device }) => device.page === page)
    if (fromSamePage.some(({ device }) => device.attempt > attempt)) {
      socket.close()
      return false
    }
    for (const earlier of fromSamePage) {
      earlier.socket.serializeAttachment(null)
      earlier.socket.close()
    }
    socket.serializeAttachment({ key, isBoard, page, attempt, heardAt: Date.now(), isSilent: false } satisfies Device)
    this.noteUse()
    return true
  }

  private lastHeard(socket: WebSocket, { heardAt }: Device) {
    return Math.max(heardAt, this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? 0)
  }

  private noteSilences(): boolean {
    const quietSince = Date.now() - this.silenceLimit()
    const changed = this.devices().filter(({ socket, device }) => {
      const isSilent = this.lastHeard(socket, device) <= quietSince
      if (isSilent === device.isSilent) return false
      socket.serializeAttachment({ ...device, isSilent } satisfies Device)
      return true
    })
    return changed.length > 0
  }

  private async checkDevicesSoon() {
    const planned = await this.ctx.storage.getAlarm()
    if (planned === null || planned > this.nextCheckAt()) await this.ctx.storage.setAlarm(this.nextCheckAt())
  }

  private async deleteRoom() {
    await this.ctx.storage.deleteAll()
    for (const socket of this.ctx.getWebSockets()) socket.close(NO_ROOM_CLOSE_CODE)
  }

  private silenceLimit() {
    return Number(this.env.SILENCE_LIMIT_SECONDS) * 1000
  }

  private nextCheckAt() {
    const now = Date.now()
    const silentFrom = this.devices().flatMap(({ socket, device }) =>
      device.isSilent ? [] : [this.lastHeard(socket, device) + this.silenceLimit()],
    )
    const nextSilence = Math.min(now + this.silenceLimit(), ...silentFrom)
    return Math.min(Math.max(nextSilence, now + SHORTEST_CHECK_GAP_MS), this.unusedAt())
  }

  private unusedAt() {
    return this.ctx.storage.kv.get<number>(LAST_USED)! + Number(this.env.UNUSED_ROOM_SECONDS) * 1000
  }

  private noteUse() {
    this.ctx.storage.kv.put(LAST_USED, Date.now())
  }

  private async picture(path: string): Promise<Response> {
    const room = this.load()
    const file = room?.game && pictureOnShow(room.game, bankGame(room.gameNumber))
    if (!room || !file || path !== this.pictureUrl(room, file)) return new Response(null, { status: 404 })
    return pictureResponse(room.gameNumber, file)
  }

  private pictureUrl({ gameId }: RoomState, file: string) {
    return `/api/rooms/${this.ctx.id.name}/pictures/${gameId}/${file}`
  }

  private load() {
    const saved = this.ctx.storage.kv.get<RoomState>(ROOM)
    return saved && resumeRoom(saved, gameNumbers)
  }

  private save(room: RoomState) {
    this.ctx.storage.kv.put(ROOM, room)
  }

  private devices() {
    return this.ctx.getWebSockets().flatMap(socket => {
      const device = deviceOn(socket)
      return device && socket.readyState === WebSocket.OPEN ? [{ socket, device }] : []
    })
  }

  private connectedKeys() {
    return new Set(this.devices().flatMap(({ device: { key, isBoard, isSilent } }) => (isBoard || isSilent ? [] : [key])))
  }

  private announceLatest() {
    const room = this.load()
    if (room) this.announce(room)
  }

  private announceAnswerInTime({ game }: RoomState, now: number) {
    clearTimeout(this.answerTimer)
    const answerAt = game && stateOf(game).answerAt
    if (answerAt !== null && now < answerAt) this.answerTimer = setTimeout(() => this.announceLatest(), answerAt - now)
  }

  private announce(room: RoomState) {
    const sentAt = Date.now()
    const surroundings = {
      bankGame,
      connectedKeys: this.connectedKeys(),
      urlOf: (file: string) => this.pictureUrl(room, file),
      now: sentAt,
    }
    for (const { socket, device } of this.devices()) {
      send(socket, { type: 'room', room: viewFor(room, device, surroundings), sentAt })
    }
    this.announceAnswerInTime(room, sentAt)
  }
}
