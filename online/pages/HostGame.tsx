import { GameControls } from '../../src/host/GameControls.tsx'
import type { DeviceStatus } from '../../src/host/onlineGame.ts'
import type { GameView } from '../../src/game/view.ts'
import type { OnlineHostControls } from '../hostControls.ts'
import type { Action } from '../room/messages.ts'
import type { HostRoomView } from '../room/room.ts'
import { DeviceRequest } from './DeviceRequest.tsx'

type Props = {
  room: HostRoomView
  game: GameView
  problem: string | null
  controls: OnlineHostControls
  act: (action: Action) => void
}

const deviceStatuses = ({ players, finalEntries }: HostRoomView): DeviceStatus[] =>
  finalEntries.map((entry, player) => {
    const { devices = 0, connected = 0 } = players[player] ?? {}
    return { ...entry, presence: connected > 0 ? 'connected' : devices > 0 ? 'lost' : 'none' }
  })

export function HostGame({ room, game, problem, controls, act }: Props) {
  const [request] = room.requests
  return (
    <>
      <div className="host-notices">
        {problem && <p className="host-warning" role="alert">{problem}</p>}
        {request && (
          <DeviceRequest
            key={request.id}
            name={room.players.find(({ id }) => id === request.player)?.name ?? ''}
            othersWaiting={room.requests.length - 1}
            onAnswer={type => act({ type, request: request.id })}
          />
        )}
      </div>
      <GameControls gameNumber={room.gameNumber} view={game} controls={controls} online={{ devices: deviceStatuses(room), showEntry: controls.showEntry }} />
    </>
  )
}
