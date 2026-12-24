import { GameControls } from '../../src/host/GameControls.tsx'
import type { HostControls } from '../../src/host/hostControls.ts'
import type { GameView } from '../../src/game/view.ts'
import type { Action } from '../room/messages.ts'
import type { HostRoomView } from '../room/room.ts'
import { DeviceRequest } from './DeviceRequest.tsx'

type Props = {
  room: HostRoomView
  game: GameView
  problem: string | null
  controls: HostControls
  act: (action: Action) => void
}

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
      <GameControls gameNumber={room.gameNumber} view={game} controls={controls} hasBuzzers />
    </>
  )
}
