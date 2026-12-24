import { type BoardMessage, type HostMessage, openChannel } from './channel.ts'
import { createObservable } from './observable.ts'
import { loadGame } from './savedGame.ts'

export function createBoardSession() {
  const game = createObservable(loadGame('board').game)
  const channel = openChannel()
  const send = (message: BoardMessage) => channel.postMessage(message)
  channel.onmessage = ({ data }: MessageEvent<HostMessage>) => {
    if (data.type === 'game') game.set(data.game)
    if (data.type === 'is-board-there') send({ type: 'board-is-here' })
  }
  send({ type: 'board-opened' })
  return { game }
}

export type BoardSession = ReturnType<typeof createBoardSession>
