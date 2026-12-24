import { useRef } from 'react'
import { Countdown } from '../Countdown.tsx'
import { Result } from '../Result.tsx'
import { FINAL_SECONDS, type Final } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { GameView } from '../game/view.ts'
import { AnswerDetails } from './AnswerDetails.tsx'
import { BetForm } from './BetForm.tsx'
import { HostClue } from './HostClue.tsx'
import type { HostControls } from './hostControls.ts'
import { MarkButtons } from './MarkButtons.tsx'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = { gameNumber: number; view: GameView; final: Final; controls: HostControls }

export function FinalControls({ gameNumber, view, final, controls }: Props) {
  const button = useRef<HTMLButtonElement>(null)
  useFocusWhenLost(button, view.step)
  const { players, clue, state: { scores } } = view
  const { take, discard } = controls

  if (final.phase === 'result') {
    return (
      <div className="finished">
        <Result final={final} players={players} scores={scores} />
        <p>Game {gameNumber} is marked as played.</p>
        <button className="primary" onClick={discard}>Set up a new game</button>
      </div>
    )
  }

  if (final.phase === 'category' || !clue?.content) {
    return (
      <div className="host-clue">
        <section className="panel prompt">
          <h1>Final clue</h1>
          <p className="host-clue-text">{clue?.title}</p>
          <p className="answer">Write down a bet from $0 to your score before the clue opens.</p>
        </section>
        <section className="panel scoring">
          <h2>Collect bets on paper</h2>
          {final.order.map(player => (
            <div className="host-player locking" key={player}>
              <span>{players[player]}</span><strong>$0 to {money(scores[player]!)}</strong>
            </div>
          ))}
          <button ref={button} onClick={() => take({ type: 'final' })}>
            Open final clue and start {FINAL_SECONDS} seconds
          </button>
        </section>
      </div>
    )
  }

  const { title, content } = clue
  const player = final.order[0]!
  const name = players[player]!
  return (
    <div className="host-clue">
      <section className="panel prompt">
        <h1>{title}{final.phase === 'writing' && <Countdown endsAt={final.endsAt} />}</h1>
        <HostClue content={content} />
        <div className="answer" role="status">
          {content.answer ? (
            <>
              {final.phase === 'writing' ? 'Answer · Host only' : 'Answer revealed'}
              <AnswerDetails answer={content.answer} />
            </>
          ) : 'Answer hidden while you play'}
        </div>
      </section>
      {final.phase === 'writing' ? (
        <section className="panel scoring">
          <h2>Collect written answers</h2>
          <p>Wait until all papers are in before revealing the answer.</p>
          <button ref={button} onClick={() => take({ type: 'show' })}>Show the answer</button>
        </section>
      ) : final.bet === null ? (
        <BetForm name={name} minimum={0} maximum={scores[player]!} onMove={take} />
      ) : (
        <section className="panel scoring">
          <h2>Score the final clue</h2>
          <div className="host-player locking">
            <span>{name}</span>
            <MarkButtons name={name} player={player} bet={final.bet} rightButton={button} onMove={take} />
          </div>
        </section>
      )}
    </div>
  )
}
