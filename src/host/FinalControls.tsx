import { useRef } from 'react'
import { AnswerCountdown } from '../AnswerCountdown.tsx'
import { Awards } from '../Awards.tsx'
import { Countdown } from '../Countdown.tsx'
import { Result } from '../Result.tsx'
import { FINAL_SECONDS, type Final, finalAllowance, maximumFinalBet } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { GameView } from '../game/view.ts'
import { AnswerDetails } from './AnswerDetails.tsx'
import { BetForm } from './BetForm.tsx'
import { HostClue } from './HostClue.tsx'
import type { HostControls } from './hostControls.ts'
import { MarkButtons } from './MarkButtons.tsx'
import { type OnlineGame, answerLabel, betLabel } from './onlineGame.ts'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = { gameNumber: number; view: GameView; final: Final; controls: HostControls; online?: OnlineGame }

export function FinalControls({ gameNumber, view, final, controls, online }: Props) {
  const button = useRef<HTMLButtonElement>(null)
  const { players, clue, isAnswerComing, writtenAnswer, state } = view
  const { scores, answerAt } = state
  const allowance = finalAllowance(state)
  useFocusWhenLost(button, view.step, isAnswerComing)
  const { take, discard } = controls

  if (final.phase === 'result') {
    return (
      <div className="finished">
        <Result final={final} players={players} scores={scores} />
        <Awards awards={view.awards} players={players} />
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
          <p className="answer">
            {online
              ? 'Names on devices bet there. Everyone else writes down a bet before the clue opens.'
              : allowance > 0
                ? `Everyone plays. Write down a bet from $0 to your score, or to ${money(allowance)} if that’s more, before the clue opens.`
                : 'Write down a bet from $0 to your score before the clue opens.'}
          </p>
        </section>
        <section className="panel scoring">
          <h2>{online ? 'Collect bets' : 'Collect bets on paper'}</h2>
          {final.order.map(player => (
            <div className="host-player locking" key={player}>
              <span>
                {players[player]}
                {online && <small>{betLabel(online.devices[player]!)}</small>}
              </span>
              <strong>$0 to {money(maximumFinalBet(state, player))}</strong>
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
  const device = online?.devices[player]
  return (
    <div className="host-clue">
      <section className="panel prompt">
        <h1>
          {title}
          {final.phase === 'writing' && <Countdown endsAt={final.endsAt} from={FINAL_SECONDS} />}
          {isAnswerComing && answerAt !== null && <AnswerCountdown answerAt={answerAt} />}
        </h1>
        <HostClue content={content} />
        <div className="answer" role="status">
          {content.answer ? (
            <>
              {final.phase === 'writing' || isAnswerComing ? 'Answer · Host only' : 'Answer revealed'}
              <AnswerDetails answer={content.answer} />
            </>
          ) : 'Answer hidden while you play'}
        </div>
      </section>
      {final.phase === 'writing' || isAnswerComing ? (
        <section className="panel scoring">
          <h2>Collect written answers</h2>
          {online && final.order.map(writer => (
            <div className="host-player locking" key={writer}>
              <span>{players[writer]}</span><span>{answerLabel(online.devices[writer]!)}</span>
            </div>
          ))}
          <p>
            {online
              ? 'Showing the answer stops anyone still typing. Collect any papers first.'
              : 'Wait until all papers are in before revealing the answer.'}
          </p>
          <button ref={button} disabled={isAnswerComing} onClick={() => take({ type: 'show' })}>Show the answer</button>
        </section>
      ) : final.bet === null && online && device?.hasBet ? (
        <section className="panel scoring">
          <h2>{name}</h2>
          <p>Nobody else has seen this bet and answer yet. They’ll appear on every screen.</p>
          <button ref={button} onClick={online.showEntry}>Show {name}’s bet and answer</button>
        </section>
      ) : final.bet === null ? (
        <BetForm
          name={name}
          note={device && device.presence !== 'none' ? `${name} didn’t bet on their device. Ask for their bet.` : undefined}
          minimum={0}
          maximum={maximumFinalBet(state, player)}
          submitLabel="Record bet"
          onBet={amount => take({ type: 'bet', amount })}
        />
      ) : (
        <section className="panel scoring">
          <h2>Score the final clue</h2>
          {writtenAnswer && <p className="written-answer">{name} wrote <strong>{writtenAnswer}</strong></p>}
          {!writtenAnswer && device?.hasBet && <p className="written-answer">{name} didn’t type an answer.</p>}
          <div className="host-player locking">
            <span>{name}</span>
            <MarkButtons name={name} player={player} bet={final.bet} rightButton={button} onMove={take} />
          </div>
        </section>
      )}
    </div>
  )
}
