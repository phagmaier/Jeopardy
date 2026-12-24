import { useObservable } from '../../src/windows/observable.ts'
import type { OnlineHostControls } from '../hostControls.ts'
import type { RoomConnection } from '../roomConnection.ts'
import { BoardScreen } from './BoardScreen.tsx'
import { CodeForm } from './CodeForm.tsx'
import { HostGame } from './HostGame.tsx'
import { HostGameHeader } from './HostGameHeader.tsx'
import { HostGone } from './HostGone.tsx'
import { HostLobby } from './HostLobby.tsx'
import { NameForm } from './NameForm.tsx'
import { Page } from './Page.tsx'
import { PlayerGame } from './PlayerGame.tsx'
import { PlayerLobby } from './PlayerLobby.tsx'

type Props = { code: string; connection: RoomConnection; controls: OnlineHostControls }

export function RoomPage({ code, connection, controls }: Props) {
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
  if (room.role === 'board') return <BoardScreen code={code} room={room} isConnected={isConnected} />
  if (room.role === 'player' && room.game) {
    return <PlayerGame code={code} room={room} game={room.game} isConnected={isConnected} act={act} />
  }

  const isHosting = room.role === 'host' && room.hasStarted
  return (
    <Page header={isHosting && <HostGameHeader code={code} players={room.players} />}>
      {!isConnected && <p className="host-warning" role="alert">You’re disconnected. Trying to get back in…</p>}
      <fieldset className="online-screen" disabled={!isConnected}>
        {isConnected && room.role !== 'host' && !room.isHostConnected && <HostGone code={code} />}
        {room.role === 'player' && <PlayerLobby room={room} act={act} />}
        {room.role === 'visitor' && <NameForm code={code} room={room} problem={problem} act={act} />}
        {room.role === 'host' && (room.game ? (
          <HostGame room={room} game={room.game} problem={problem} controls={controls} act={act} />
        ) : <HostLobby code={code} room={room} problem={problem} act={act} />)}
      </fieldset>
    </Page>
  )
}
