import { betweenClues, isPicking } from '../game/game.ts'
import { money } from '../game/money.ts'
import { moodOf } from '../game/moods.ts'
import type { GameView } from '../game/view.ts'
import { PlayerFace } from '../PlayerFace.tsx'
import { CluePicker } from './CluePicker.tsx'
import { DailyDoubleBet } from './DailyDoubleBet.tsx'
import { FinalControls } from './FinalControls.tsx'
import { OpenClueControls } from './OpenClueControls.tsx'
import { ReadingTimeOption } from './ReadingTimeOption.tsx'
import { ScoreCorrection } from './ScoreCorrection.tsx'
import type { HostControls } from './hostControls.ts'
import type { OnlineGame } from './onlineGame.ts'

type Props = { gameNumber: number; view: GameView; controls: HostControls; online?: OnlineGame }

export function GameControls({ gameNumber, view, controls, online }: Props) {
  const { players, looks, state, clue } = view
  const { open, final } = state
  const finished = final?.phase === 'result'
  const between = betweenClues(state)
  const isPickerConnected = online?.devices[state.picker]?.presence === 'connected'
  const abandon = () => {
    if (confirm('Abandon this game? The scores will be lost, and this can’t be undone.')) controls.discard()
  }
  return (
    <>
      <main className="round">
        {open?.dailyDouble && clue && !clue.content ? (
          <DailyDoubleBet
            title={clue.title}
            picker={players[state.picker] ?? ''}
            maximum={open.dailyDouble.maximum}
            isPickerConnected={isPickerConnected}
            onMove={controls.take}
          />
        ) : open && clue?.content ? (
          <OpenClueControls
            title={clue.title}
            content={clue.content}
            players={players}
            open={open}
            answerAt={view.isAnswerComing ? state.answerAt : null}
            step={view.step}
            hasBuzzers={online !== undefined}
            onMove={controls.take}
          />
        ) : final ? (
          <FinalControls gameNumber={gameNumber} view={view} final={final} controls={controls} online={online} />
        ) : (
          <CluePicker view={view} isPickerConnected={isPickerConnected} onMove={controls.take} />
        )}
      </main>
      <footer className="host-totals">
        <ul aria-label="Scores" aria-live="polite">
          {players.map((name, player) => (
            <li key={name} className={isPicking(state, player) || (finished && final.winners.includes(player)) ? 'picking' : undefined}>
              <PlayerFace look={looks[player]!} mood={moodOf(state, player)} />
              <span>{name}</span>
              <strong>{money(state.scores[player] ?? 0)}</strong>
            </li>
          ))}
        </ul>
        <div className="actions">
          <button onClick={controls.undo} disabled={view.step === 0}>Undo last step</button>
          {(between || (finished && final.skipped)) && (
            <ScoreCorrection players={players} scores={state.scores} onMove={controls.take} />
          )}
          {!finished && (
            <>
              {between && !final && (
                <ReadingTimeOption
                  isHostPlaying={view.isHostPlaying}
                  hasReadingTime={view.hasReadingTime}
                  onChoose={controls.chooseReadingTime}
                />
              )}
              <label className="host-option">
                Host is playing too
                <input
                  className="switch"
                  type="checkbox"
                  role="switch"
                  checked={open?.isHostPlaying ?? (final?.phase === 'writing' ? final.isHostPlaying : view.isHostPlaying)}
                  disabled={!between}
                  onChange={event => controls.chooseHostPlaying(event.target.checked)}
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
