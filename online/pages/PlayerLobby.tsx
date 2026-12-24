import { useRef } from 'react'
import { useFocusWhenLost } from '../../src/host/useFocusWhenLost.ts'
import { PlayerFace } from '../../src/PlayerFace.tsx'
import type { Action } from '../room/messages.ts'
import type { PlayerRoomView } from '../room/room.ts'
import { connectionLabel } from './connectionLabel.ts'

type Props = { room: PlayerRoomView; act: (action: Action) => void }

export function PlayerLobby({ room, act }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useFocusWhenLost(heading, 0)
  const you = room.players.find(({ id }) => id === room.you)

  return (
    <main className="panel setup">
      <h1 ref={heading} tabIndex={-1}>You’re in, {you?.name}</h1>
      <p>Waiting for the host to start.</p>
      <ul className="roster" aria-label="Who’s playing">
        {room.players.map((player, index) => (
          <li key={player.id} className="setup-row">
            <PlayerFace player={index} />
            <span className="roster-name">{player.name}{player.id === room.you && ' (you)'}</span>
            <small>{connectionLabel(player)}</small>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => act({ type: 'leave' })}>Use another name</button>
    </main>
  )
}
