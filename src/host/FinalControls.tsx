import { useRef } from 'react'
import { Countdown } from '../Countdown.tsx'
import { Result } from '../Result.tsx'
import { finalClueOf } from '../bank/bank.ts'
import { FINAL_SECONDS, type Final, type Game } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { HostSession } from '../windows/hostSession.ts'
import { AnswerDetails } from './AnswerDetails.tsx'
import { BetForm } from './BetForm.tsx'
import { HostClue } from './HostClue.tsx'
import { MarkButtons } from './MarkButtons.tsx'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = { game: Game; final: Final; scores: number[]; session: HostSession }

export function FinalControls({ game, final, scores, session }: Props) {
  const button = useRef<HTMLButtonElement>(null)
  useFocusWhenLost(button, game.steps.length)
  const { players, isHostPlaying, gameNumber } = game
  const { title, clue } = finalClueOf(gameNumber)
  const { take } = session

  if (final.phase === 'result') {
    return (
      <div className="finished">
        <Result final={final} players={players} scores={scores} />
        <p>Game {gameNumber} is marked as played.</p>
        <button className="primary" onClick={session.discard}>Set up a new game</button>
      </div>
    )
  }

  if (final.phase === 'category') {
    return (
      <div className="host-clue">
        <section className="panel prompt">
          <h1>Final clue</h1>
          <p className="host-clue-text">{title}</p>
          <p className="answer">Write down a bet from $0 to your score before the clue opens.</p>
        </section>
        <section className="panel scoring">
          <h2>Collect bets on paper</h2>
          {final.order.map(player => (
            <div className="host-player locking" key={player}>
              <span>{players[player]}</span><strong>$0 to {money(scores[player]!)}</strong>
            </div>
          ))}
          <button ref={button} onClick={() => take({ type: 'final', isHostPlaying, startedAt: Date.now() })}>
            Open final clue and start {FINAL_SECONDS} seconds
          </button>
        </section>
      </div>
    )
  }

  const player = final.order[0]!
  const name = players[player]!
  return (
    <div className="host-clue">
      <section className="panel prompt">
        <h1>{title}{final.phase === 'writing' && <Countdown endsAt={final.endsAt} />}</h1>
        <HostClue gameNumber={gameNumber} clue={clue} />
        <div className="answer" role="status">
          {final.phase === 'writing' && final.isHostPlaying ? 'Answer hidden while you play' : (
            <>
              {final.phase === 'writing' ? 'Answer · Host only' : 'Answer revealed'}
              <AnswerDetails clue={clue} />
            </>
          )}
        </div>
      </section>
      {final.phase === 'writing' ? (
        <section className="panel scoring">
          <h2>Collect written answers</h2>
          <p>Wait until all papers are in before revealing the answer.</p>
          <button ref={button} onClick={() => take({ type: 'show' })}>Show the answer</button>
        </section>
      ) : final.bet === null ? (
        <BetForm name={name} minimum={0} maximum={scores[player]!} onStep={take} />
      ) : (
        <section className="panel scoring">
          <h2>Score the final clue</h2>
          <div className="host-player locking">
            <span>{name}</span>
            <MarkButtons name={name} player={player} bet={final.bet} rightButton={button} onStep={take} />
          </div>
        </section>
      )}
    </div>
  )
}
