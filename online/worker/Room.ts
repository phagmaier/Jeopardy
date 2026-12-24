import { DurableObject } from 'cloudflare:workers'
import { NO_ROOM_CLOSE_CODE, type ServerMessage, parseClientMessage } from '../room/messages.ts'
import { type RoomState, applyAction, newRoom, viewFor } from '../room/room.ts'

const ROOM = 'room'

const send = (socket: WebSocket, message: ServerMessage) => socket.send(JSON.stringify(message))
const keyOf = (socket: WebSocket): string | null => socket.deserializeAttachment()

export class Room extends DurableObject {
  create(hostKey: string, gameNumber: number): boolean {
    if (this.load()) return false
    this.ctx.storage.kv.put(ROOM, newRoom(hostKey, gameNumber))
    return true
  }

  override fetch(): Response {
    const { 0: client, 1: server } = new WebSocketPair()
    if (this.load()) {
      this.ctx.acceptWebSocket(server)
    } else {
      server.accept()
      server.close(NO_ROOM_CLOSE_CODE)
    }
    return new Response(null, { status: 101, webSocket: client })
  }

  override webSocketMessage(socket: WebSocket, text: string | ArrayBuffer) {
    const room = this.load()
    if (!room) return
    const message = typeof text === 'string' ? parseClientMessage(text) : null
    const key = keyOf(socket)
    if (message?.type === 'hello') {
      if (key) return
      socket.serializeAttachment(message.key)
      return this.announce(room)
    }
    if (!message || !key) return
    const result = applyAction(room, key, message)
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

  private load() {
    return this.ctx.storage.kv.get<RoomState>(ROOM)
  }

  private announceLatest() {
    const room = this.load()
    if (room) this.announce(room)
  }

  private announce(room: RoomState) {
    const devices = this.ctx.getWebSockets().flatMap(socket => {
      const key = keyOf(socket)
      return key && socket.readyState === WebSocket.OPEN ? [{ socket, key }] : []
    })
    const connectedKeys = new Set(devices.map(({ key }) => key))
    for (const { socket, key } of devices) send(socket, { type: 'room', room: viewFor(room, key, connectedKeys) })
  }
}
