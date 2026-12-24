import type { SubmitEventHandler } from 'react'
import { MAX_PLAYERS } from '../../src/game/game.ts'
import { MAX_NAME_LENGTH } from '../../src/game/setup.ts'
import { PlayerFace } from '../../src/PlayerFace.tsx'
import type { Action } from '../room/messages.ts'
import type { RoomView } from '../room/room.ts'

type Props = { code: string; room: RoomView; problem: string | null; act: (action: Action) => void }

export function NameForm({ code, room, problem, act }: Props) {
  const isFull = room.players.length === MAX_PLAYERS

  const join: SubmitEventHandler<HTMLFormElement> = event => {
    event.preventDefault()
    act({ type: 'join', name: String(new FormData(event.currentTarget).get('name')) })
  }

  return (
    <main className="panel setup">
      <h1>Who are you?</h1>
      <p>Joining game {code}</p>
      {!isFull && (
        <form className="online-form" onSubmit={join}>
          <label>
            Your name or team name
            <input name="name" type="text" maxLength={MAX_NAME_LENGTH} autoFocus autoComplete="off" required />
          </label>
          <button className="primary start" type="submit">Join</button>
        </form>
      )}
      {problem && <p className="problem" role="alert">{problem}</p>}
      {room.players.length > 0 && (
        <section className="name-choices">
          <h2>{isFull ? `All ${MAX_PLAYERS} names are here. Choose yours:` : 'Or choose a name that’s already here'}</h2>
          <ul>
            {room.players.map(({ id, name, devices }, player) => (
              <li key={id}>
                <button type="button" onClick={() => act({ type: 'share', player: id })}>
                  <PlayerFace player={player} />
                  <span>{name}</span>
                  {devices > 0 && <small>Share</small>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
