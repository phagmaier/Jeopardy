import { type Game, betweenClues, stateOf } from '../game/game.ts'
import { money } from '../game/money.ts'
import { PlayerFace } from '../PlayerFace.tsx'
import type { HostSession } from '../windows/hostSession.ts'
import { CluePicker } from './CluePicker.tsx'
import { DailyDoubleBet } from './DailyDoubleBet.tsx'
import { FinalControls } from './FinalControls.tsx'
import { OpenClueControls } from './OpenClueControls.tsx'
import { ScoreCorrection } from './ScoreCorrection.tsx'

type Props = { game: Game; session: HostSession }

export function GameControls({ game, session }: Props) {
  const state = stateOf(game)
  const { open, final } = state
  const finished = final?.phase === 'result'
  const between = betweenClues(state)
  const abandon = () => {
    if (confirm('Abandon this game? The scores will be lost, and this can’t be undone.')) session.discard()
  }
  return (
    <>
      <main className="round">
        {open?.dailyDouble?.bet === null ? (
          <DailyDoubleBet
            gameNumber={game.gameNumber}
            open={open}
            picker={game.players[state.picker] ?? ''}
            maximum={open.dailyDouble.maximum}
            onStep={session.take}
          />
        ) : open ? (
          <OpenClueControls
            gameNumber={game.gameNumber}
            players={game.players}
            open={open}
            step={game.steps.length}
            onStep={session.take}
          />
        ) : final ? (
          <FinalControls game={game} final={final} scores={state.scores} session={session} />
        ) : (
          <CluePicker
            gameNumber={game.gameNumber}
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
            <li key={name} className={(!open && !final && state.picker === player) || (finished && final.winners.includes(player)) ? 'picking' : undefined}>
              <PlayerFace player={player} />
              <span>{name}</span>
              <strong>{money(state.scores[player] ?? 0)}</strong>
            </li>
          ))}
        </ul>
        <div className="actions">
          <button onClick={session.undo} disabled={game.steps.length === 0}>Undo last step</button>
          {(between || (finished && final.skipped)) && (
            <ScoreCorrection players={game.players} scores={state.scores} onStep={session.take} />
          )}
          {!finished && (
            <>
              <label className="host-option">
                Host is playing too
                <input
                  className="switch"
                  type="checkbox"
                  role="switch"
                  checked={open?.isHostPlaying ?? (final?.phase === 'writing' ? final.isHostPlaying : game.isHostPlaying)}
                  disabled={!between}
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
