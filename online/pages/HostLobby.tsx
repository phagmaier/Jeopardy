import { useRef } from 'react'
import { MAX_PLAYERS } from '../../src/game/game.ts'
import { useFocusWhenLost } from '../../src/host/useFocusWhenLost.ts'
import { StarterChoice } from '../../src/StarterChoice.tsx'
import { PlayerFace } from '../../src/PlayerFace.tsx'
import type { Action } from '../room/messages.ts'
import type { RoomView } from '../room/room.ts'
import { AddNameForm } from './AddNameForm.tsx'
import { Invite } from './Invite.tsx'
import { NameField } from './NameField.tsx'
import { connectionLabel } from './connectionLabel.ts'

type Props = { code: string; room: RoomView; problem: string | null; act: (action: Action) => void }

export function HostLobby({ code, room, problem, act }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useFocusWhenLost(heading, room.players.length)

  return (
    <main className="lobby host-lobby">
      <Invite code={code} />
      <section className="panel setup">
        <div className="setup-heading">
          <h1 ref={heading} tabIndex={-1}>Who’s playing?</h1>
          <strong>Game {room.gameNumber}</strong>
        </div>
        <p>Names appear as people join. Add anyone who has no device.</p>
        {room.players.length > 0 && (
          <ul className="roster" aria-label="Names">
            {room.players.map((player, index) => (
              <li key={player.id} className="setup-row">
                <PlayerFace player={index} />
                <NameField name={player.name} onRename={name => act({ type: 'rename', player: player.id, name })} />
                <small>{connectionLabel(player)}</small>
                <StarterChoice
                  label={player.name}
                  isStarter={player.id === room.starterId}
                  onChoose={() => act({ type: 'starter', player: player.id })}
                />
                <button
                  type="button"
                  className="remove"
                  aria-label={`Remove ${player.name}`}
                  onClick={() => act({ type: 'remove', player: player.id })}
                >×</button>
              </li>
            ))}
          </ul>
        )}
        {room.players.length < MAX_PLAYERS && (
          <AddNameForm players={room.players} onAdd={name => act({ type: 'add', name })} />
        )}
        {problem && <p className="problem" role="alert">{problem}</p>}
      </section>
    </main>
  )
}
