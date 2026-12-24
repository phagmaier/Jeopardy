import { type Game, isBoardFinished, stateOf } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { HostSession } from '../windows/hostSession.ts'
import { CluePicker } from './CluePicker.tsx'
import { OpenClueControls } from './OpenClueControls.tsx'
import { ScoreCorrection } from './ScoreCorrection.tsx'

type Props = { game: Game; session: HostSession }

export function GameControls({ game, session }: Props) {
  const state = stateOf(game)
  return (
    <>
      <main>
        {state.open ? (
          <OpenClueControls players={game.players} open={state.open} step={game.steps.length} onStep={session.take} />
        ) : isBoardFinished(state) ? (
          <>
            <h1>The board is finished</h1>
            <button onClick={session.discard}>Set up a new game</button>
          </>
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
        <ul>
          {game.players.map((name, player) => (
            <li key={name}>
              {name} <strong>{money(state.scores[player] ?? 0)}</strong>
            </li>
          ))}
        </ul>
        {!state.open && <ScoreCorrection players={game.players} scores={state.scores} onStep={session.take} />}
        <button onClick={session.undo} disabled={game.steps.length === 0}>
          Undo last step
        </button>
      </footer>
    </>
  )
}
