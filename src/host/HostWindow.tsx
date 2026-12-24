import { type Game, stateOf } from '../game/game.ts'
import type { HostSession, RunningHost } from '../windows/hostSession.ts'
import { useObservable } from '../windows/observable.ts'
import { GameControls } from './GameControls.tsx'
import { SetupForm } from './SetupForm.tsx'

const openBoardWindow = () => window.open('?board', 'trivia-night-board', 'popup,width=1280,height=720')

export function HostWindow({ session }: { session: HostSession }) {
  const view = useObservable(session.view)
  if (view.status === 'checking') return null
  if (view.status === 'elsewhere') {
    return (
      <main className="host-elsewhere">
        <h1>The game is already being run in another window</h1>
        <p>Use that window to host. If you’ve closed it, you can continue the game here.</p>
        <button onClick={() => void session.claim()}>Try again</button>
      </main>
    )
  }
  return <RunningHostWindow session={session} view={view} />
}

function RunningHostWindow({ session, view }: { session: HostSession; view: RunningHost }) {
  const { game, isBoardConnected, canSave, hasUnreadableSave } = view
  const abandon = () => {
    if (confirm('Abandon this game? The scores will be lost, and this can’t be undone.')) session.discard()
  }
  return (
    <div className="host">
      <header className="host-bar">
        <button onClick={openBoardWindow} disabled={isBoardConnected}>
          Open board window
        </button>
        <span role="status">{isBoardConnected ? 'Board window is connected' : 'Board window is not open'}</span>
        {game && <HostPlayingOption game={game} onChoose={session.chooseHostPlaying} />}
        {game && <button onClick={abandon}>Abandon game</button>}
      </header>
      {!canSave && (
        <p role="alert" className="host-warning">
          This browser can’t save the game. You can keep playing, but the game won’t survive a refresh.
        </p>
      )}
      {hasUnreadableSave && (
        <p role="alert" className="host-warning">
          There’s an unfinished game here that this version can’t read. Starting a new game replaces it.
        </p>
      )}
      {game ? <GameControls game={game} session={session} /> : <SetupForm onStart={session.start} />}
    </div>
  )
}

function HostPlayingOption({ game, onChoose }: { game: Game; onChoose: (isHostPlaying: boolean) => void }) {
  const { open } = stateOf(game)
  return (
    <label>
      <input
        type="checkbox"
        checked={open ? open.isHostPlaying : game.isHostPlaying}
        disabled={open !== null}
        onChange={event => onChoose(event.target.checked)}
      />
      Host is playing too
    </label>
  )
}
