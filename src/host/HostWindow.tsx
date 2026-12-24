import { type KeyboardEvent, useRef, useState } from 'react'
import { loadPlayedGames } from '../bank/playedGames.ts'
import { type Game, isClueOpen, stateOf } from '../game/game.ts'
import type { HostSession, RunningHost } from '../windows/hostSession.ts'
import { useObservable } from '../windows/observable.ts'
import { GameControls } from './GameControls.tsx'
import { PictureCredits } from './PictureCredits.tsx'
import { SetupForm } from './SetupForm.tsx'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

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

const ignoreHeldEnter = (event: KeyboardEvent) => {
  if (event.key === 'Enter' && event.repeat) event.preventDefault()
}

function RunningHostWindow({ session, view }: { session: HostSession; view: RunningHost }) {
  const { game, isBoardConnected, canSave, hasUnreadableSave } = view
  const abandon = () => {
    if (confirm('Abandon this game? The scores will be lost, and this can’t be undone.')) session.discard()
  }
  return (
    <div className="host" onKeyDown={ignoreHeldEnter}>
      <header className="host-bar">
        <button onClick={openBoardWindow} disabled={isBoardConnected}>
          Open board window
        </button>
        <span role="status">{isBoardConnected ? 'Board window is connected' : 'Board window is not open'}</span>
        {game && <HostPlayingOption game={game} onChoose={session.chooseHostPlaying} />}
        {game && !stateOf(game).isFinished && <button onClick={abandon}>Abandon game</button>}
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
      {game ? <GameControls game={game} session={session} /> : <SetupScreen onStart={session.start} />}
    </div>
  )
}

function SetupScreen({ onStart }: { onStart: (game: Game) => void }) {
  const [playedGames] = useState(loadPlayedGames)
  const [isShowingCredits, setShowingCredits] = useState(false)
  const creditsButton = useRef<HTMLButtonElement>(null)
  useFocusWhenLost(creditsButton, Number(isShowingCredits))
  return (
    <>
      {isShowingCredits && <PictureCredits playedGames={playedGames} onClose={() => setShowingCredits(false)} />}
      <div hidden={isShowingCredits}>
        <SetupForm playedGames={playedGames} onStart={onStart} />
        <button ref={creditsButton} onClick={() => setShowingCredits(true)}>Picture credits</button>
      </div>
    </>
  )
}

function HostPlayingOption({ game, onChoose }: { game: Game; onChoose: (isHostPlaying: boolean) => void }) {
  const state = stateOf(game)
  const opened = state.open ?? (state.final?.isOpen ? state.final : null)
  return (
    <label>
      <input
        type="checkbox"
        checked={opened ? opened.isHostPlaying : game.isHostPlaying}
        disabled={isClueOpen(state)}
        onChange={event => onChoose(event.target.checked)}
      />
      Host is playing too
    </label>
  )
}
