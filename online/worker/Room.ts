import { DurableObject } from 'cloudflare:workers'
import { pictureOnShow } from '../../src/game/view.ts'
import { NO_ROOM_CLOSE_CODE, type ServerMessage, parseClientMessage } from '../room/messages.ts'
import { type RoomState, type Viewer, applyAction, newRoom, viewFor } from '../room/room.ts'
import { bankGame, gameNumbers, pictureResponse } from './bank.ts'

const ROOM = 'room'

const send = (socket: WebSocket, message: ServerMessage) => socket.send(JSON.stringify(message))
const viewerOn = (socket: WebSocket): Viewer | null => socket.deserializeAttachment()

export class Room extends DurableObject {
  create(hostKey: string, gameNumber: number): boolean {
    if (this.load()) return false
    this.ctx.storage.kv.put(ROOM, newRoom(hostKey, gameNumber))
    return true
  }

  override fetch(request: Request): Response | Promise<Response> {
    return request.headers.get('Upgrade') === 'websocket' ? this.openSocket() : this.picture(new URL(request.url).pathname)
  }

  override webSocketMessage(socket: WebSocket, text: string | ArrayBuffer) {
    const room = this.load()
    if (!room) return
    const message = typeof text === 'string' ? parseClientMessage(text) : null
    const viewer = viewerOn(socket)
    if (message?.type === 'hello') {
      if (viewer) return
      const { key, isBoard } = message
      socket.serializeAttachment({ key, isBoard } satisfies Viewer)
      return this.announce(room)
    }
    if (!message || !viewer) return
    if (viewer.isBoard) return send(socket, { type: 'problem', problem: 'The board only shows the game.' })
    const result = applyAction(room, viewer.key, message, { now: Date.now(), gameNumbers })
    if ('problem' in result) return send(socket, { type: 'problem', problem: result.problem })
    if (result === room) return
    this.ctx.storage.kv.put(ROOM, result)
    this.announce(result)
  }

  override webSocketClose(socket: WebSocket) {
    socket.close()
    this.announceLatest()
  }

  override webSocketError() {
    this.announceLatest()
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
    return this.ctx.storage.kv.get<RoomState>(ROOM)
  }

  private announceLatest() {
    const room = this.load()
    if (room) this.announce(room)
  }

  private announce(room: RoomState) {
    const viewers = this.ctx.getWebSockets().flatMap(socket => {
      const viewer = viewerOn(socket)
      return viewer && socket.readyState === WebSocket.OPEN ? [{ socket, viewer }] : []
    })
    const surroundings = {
      bank: bankGame(room.gameNumber),
      connectedKeys: new Set(viewers.flatMap(({ viewer }) => (viewer.isBoard ? [] : [viewer.key]))),
      urlOf: (file: string) => this.pictureUrl(room, file),
    }
    const sentAt = Date.now()
    for (const { socket, viewer } of viewers) {
      send(socket, { type: 'room', room: viewFor(room, viewer, surroundings), sentAt })
    }
  }
}
