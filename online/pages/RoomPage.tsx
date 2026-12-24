import { useObservable } from '../../src/windows/observable.ts'
import type { RoomConnection } from '../roomConnection.ts'
import { CodeForm } from './CodeForm.tsx'
import { HostLobby } from './HostLobby.tsx'
import { NameForm } from './NameForm.tsx'
import { Page } from './Page.tsx'
import { PlayerLobby } from './PlayerLobby.tsx'

export function RoomPage({ code, connection }: { code: string; connection: RoomConnection }) {
  const { status, room, problem } = useObservable(connection.view)

  if (status === 'missing') {
    return (
      <Page>
        <main className="online-screen">
          <section className="panel setup">
            <h1>There’s no game {code}</h1>
            <p>Check the code with the host and try again.</p>
            <CodeForm />
          </section>
        </main>
      </Page>
    )
  }

  if (!room) return <Page><p className="online-screen" role="status">Connecting to game {code}…</p></Page>

  const isConnected = status === 'connected'
  const { act } = connection
  return (
    <Page>
      {!isConnected && <p className="host-warning" role="alert">You’re disconnected. Trying to get back in…</p>}
      <fieldset className="online-screen" disabled={!isConnected}>
        {room.role === 'host' && <HostLobby code={code} room={room} problem={problem} act={act} />}
        {room.role === 'player' && <PlayerLobby room={room} act={act} />}
        {room.role === 'visitor' && <NameForm code={code} room={room} problem={problem} act={act} />}
      </fieldset>
    </Page>
  )
}
