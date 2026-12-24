import { type Game, isBoardFinished, stateOf } from '../game/game.ts'
import { money } from '../game/money.ts'
import { PlayerFace } from '../PlayerFace.tsx'
import type { HostSession } from '../windows/hostSession.ts'
import { CluePicker } from './CluePicker.tsx'
import { DailyDoubleBet } from './DailyDoubleBet.tsx'
import { OpenClueControls } from './OpenClueControls.tsx'
import { ScoreCorrection } from './ScoreCorrection.tsx'

type Props = { game: Game; session: HostSession }

export function GameControls({ game, session }: Props) {
  const state = stateOf(game)
  const { open } = state
  const finished = isBoardFinished(state)
  const abandon = () => {
    if (confirm('Abandon this game? The scores will be lost, and this can’t be undone.')) session.discard()
  }
  return (
    <>
      <main className="round">
        {open?.dailyDouble?.bet === null ? (
          <DailyDoubleBet
            open={open}
            picker={game.players[state.picker] ?? ''}
            maximum={open.dailyDouble.maximum}
            onStep={session.take}
          />
        ) : open ? (
          <OpenClueControls players={game.players} open={open} step={game.steps.length} onStep={session.take} />
        ) : finished ? (
          <div className="finished">
            <h1>Both boards complete!</h1>
            <button className="primary" onClick={session.discard}>Set up a new game</button>
          </div>
        ) : (
          <CluePicker
            picker={game.players[state.picker] ?? ''}
            isHostPlaying={game.isHostPlaying}
            state={state}
            step={game.steps.length}
            onStep={session.take}
          />
        )}
      </main>
      <footer className="host-totals">
        <ul aria-label="Scores" aria-live="polite">
          {game.players.map((name, player) => (
            <li key={name} className={!open && !finished && state.picker === player ? 'picking' : undefined}>
              <PlayerFace player={player} />
              <span>{name}</span>
              <strong>{money(state.scores[player] ?? 0)}</strong>
            </li>
          ))}
        </ul>
        <div className="actions">
          <button onClick={session.undo} disabled={game.steps.length === 0}>Undo last step</button>
          {!open && <ScoreCorrection players={game.players} scores={state.scores} onStep={session.take} />}
          {!finished && (
            <>
              <label className="host-option">
                Host is playing too
                <input
                  className="switch"
                  type="checkbox"
                  role="switch"
                  checked={open ? open.isHostPlaying : game.isHostPlaying}
                  disabled={open !== null}
                  onChange={event => session.chooseHostPlaying(event.target.checked)}
                />
              </label>
              <button className="abandon" onClick={abandon}>Abandon game</button>
            </>
          )}
        </div>
      </footer>
    </>
  )
}
