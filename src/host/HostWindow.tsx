import { useState } from 'react'
import type { Game } from '../game/game.ts'
import type { HostSession, RunningHost } from '../windows/hostSession.ts'
import { useObservable } from '../windows/observable.ts'
import { useLocalView } from '../windows/useLocalView.ts'
import { GameControls } from './GameControls.tsx'
import { SetupForm } from './SetupForm.tsx'
import { ignoreHeldEnter } from './ignoreHeldEnter.ts'

export function HostWindow({ session }: { session: HostSession }) {
  const view = useObservable(session.view)
  if (view.status === 'checking') return null
  if (view.status === 'elsewhere') {
    return (
      <main className="host-elsewhere panel">
        <h1>Another window is hosting</h1>
        <p>Use that window to host. If you’ve closed it, you can continue the game here.</p>
        <button className="primary" onClick={() => void session.claim()}>Try again</button>
      </main>
    )
  }
  return <RunningHostWindow session={session} view={view} />
}

function RunningHostWindow({ session, view }: { session: HostSession; view: RunningHost }) {
  const { game, isBoardConnected, canSave, hasUnreadableSave, areResultsCurrent } = view
  const [blocked, setBlocked] = useState(false)
  const openBoard = () => {
    const board = window.open('?board', 'trivia-night-board', 'popup,width=1280,height=720')
    setBlocked(!board)
    board?.focus()
  }
  return (
    <div className="host" onKeyDown={ignoreHeldEnter}>
      <header className="host-bar">
        <div className="brand"><img src="/buzzer.svg" alt="" width="40" height="40" /> Host console</div>
        <span role="status" className={isBoardConnected ? 'connected' : ''}>
          {isBoardConnected ? 'Board connected' : 'Board offline'}
        </span>
        <button onClick={openBoard} disabled={isBoardConnected}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8m-4-4v4" />
          </svg>
          Open board window
        </button>
      </header>
      {blocked && !isBoardConnected && (
        <p role="alert" className="host-warning">Board blocked. Allow pop-ups for this site, then open the board again.</p>
      )}
      {!canSave && (
        <p role="alert" className="host-warning">
          This browser can’t save the game. You can keep playing, but the game won’t survive a refresh.
        </p>
      )}
      {canSave && !areResultsCurrent && (
        <p role="alert" className="host-warning">
          The saved results can’t be read or updated, so this game may be missing from them. The game itself isn’t affected.
        </p>
      )}
      {hasUnreadableSave && (
        <p role="alert" className="host-warning">
          There’s an unfinished game here that this version can’t read. Starting a new game replaces it.
        </p>
      )}
      {game ? <LocalGameControls game={game} session={session} /> : <SetupForm onStart={session.start} />}
    </div>
  )
}

function LocalGameControls({ game, session }: { game: Game; session: HostSession }) {
  return <GameControls gameNumber={game.gameNumber} view={useLocalView(game, 'host')} controls={session} />
}
