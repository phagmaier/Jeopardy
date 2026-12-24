import type { SubmitEventHandler } from 'react'
import { MAX_PLAYERS } from '../../src/game/game.ts'
import { MAX_NAME_LENGTH } from '../../src/game/setup.ts'
import { PlayerFace } from '../../src/PlayerFace.tsx'
import type { Action } from '../room/messages.ts'
import type { VisitorRoomView } from '../room/room.ts'

type Props = { code: string; room: VisitorRoomView; problem: string | null; act: (action: Action) => void }

export function NameForm({ code, room, problem, act }: Props) {
  const { players, hasStarted, request } = room
  const isFull = players.length === MAX_PLAYERS
  const requested = players.find(({ id }) => id === request?.player)?.name

  let choicesHeading = 'Or choose a name that’s already here'
  if (isFull) choicesHeading = `All ${MAX_PLAYERS} names are here. Choose yours:`
  if (hasStarted) choicesHeading = 'The game has started. Choose your name:'

  const join: SubmitEventHandler<HTMLFormElement> = event => {
    event.preventDefault()
    act({ type: 'join', name: String(new FormData(event.currentTarget).get('name')) })
  }

  return (
    <main className="panel setup">
      <h1>Who are you?</h1>
      <p>Joining game {code}</p>
      {requested && (
        <p className="online-notice" role="status">
          {request?.isRefused ? `The host didn’t let you play as ${requested}.` : `Waiting for the host to let you play as ${requested}…`}
        </p>
      )}
      {!isFull && !hasStarted && (
        <form className="online-form" onSubmit={join}>
          <label>
            Your name or team name
            <input name="name" type="text" maxLength={MAX_NAME_LENGTH} autoFocus autoComplete="off" required />
          </label>
          <button className="primary start" type="submit">Join</button>
        </form>
      )}
      {problem && <p className="problem" role="alert">{problem}</p>}
      {players.length > 0 && (
        <section className="name-choices">
          <h2>{choicesHeading}</h2>
          <ul>
            {players.map(({ id, name, devices }, player) => (
              <li key={id}>
                <button type="button" onClick={() => act({ type: 'share', player: id })}>
                  <PlayerFace player={player} />
                  <span>{name}</span>
                  {devices > 0 && <small>{hasStarted ? 'Ask to share' : 'Share'}</small>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="online-aside">Setting up the TV? <a href={`/${code}/board`}>Show only the board</a></p>
      <p className="online-aside">Host’s device not working? <a href={`/${code}/host`}>Take over as host</a></p>
    </main>
  )
}
