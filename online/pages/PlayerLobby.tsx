import { useRef } from 'react'
import { useFocusWhenLost } from '../../src/host/useFocusWhenLost.ts'
import { LookPicker } from '../../src/LookPicker.tsx'
import { PlayerFace } from '../../src/PlayerFace.tsx'
import type { Action } from '../room/messages.ts'
import { type PlayerRoomView, looksOfOthers } from '../room/room.ts'
import { connectionLabel } from './connectionLabel.ts'

type Props = { room: PlayerRoomView; act: (action: Action) => void }

export function PlayerLobby({ room, act }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useFocusWhenLost(heading, 0)
  const you = room.players.find(({ id }) => id === room.you)

  return (
    <main className="panel setup">
      <h1 ref={heading} tabIndex={-1}>You’re in, {you?.name}</h1>
      <p>Waiting for the host to start. Tap your face to change it.</p>
      <ul className="roster" aria-label="Who’s playing">
        {room.players.map(player => (
          <li key={player.id} className="setup-row">
            {player.id === room.you ? (
              <LookPicker
                name={player.name}
                look={player.look}
                others={looksOfOthers(room.players, player.id)}
                onChooseAvatar={avatar => act({ type: 'choose-avatar', player: player.id, avatar })}
                onChooseColor={color => act({ type: 'choose-color', player: player.id, color })}
              />
            ) : <PlayerFace look={player.look} />}
            <span className="roster-name">{player.name}{player.id === room.you && ' (you)'}</span>
            <small>{connectionLabel(player)}</small>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => act({ type: 'leave' })}>Use another name</button>
    </main>
  )
}
