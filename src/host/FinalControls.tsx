import { useRef } from 'react'
import type { FinalClue } from '../bank/format.ts'
import {
  FINAL_COUNTDOWN_SECONDS,
  type FinalClueState,
  type Game,
  type GameState,
  type Step,
  nextFinalMark,
} from '../game/game.ts'
import { money } from '../game/money.ts'
import { BetForm } from './BetForm.tsx'
import { ClueDetails } from './ClueDetails.tsx'
import { CountdownControl } from './CountdownControl.tsx'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = {
  finalClue: FinalClue
  game: Game
  state: GameState
  final: FinalClueState
  onStep: (step: Step) => void
  onCountDown: () => void
}

export function FinalControls({ finalClue, game, state, final, onStep, onCountDown }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const winnerButton = useRef<HTMLButtonElement>(null)
  const next = nextFinalMark(final)
  const afterAnswer = next === undefined ? winnerButton : input
  useFocusWhenLost(final.answerShown ? afterAnswer : heading, game.steps.length)
  const nameOf = (player: number) => game.players[player] ?? ''

  return (
    <div className="host-clue">
      <section>
        <h1 ref={heading} tabIndex={-1}>
          Final clue: {finalClue.title}
        </h1>
        {final.isOpen ? (
          <ClueDetails
            clue={finalClue.clue}
            gameNumber={game.gameNumber}
            isAnswerHidden={final.isHostPlaying && !final.answerShown}
            answerShown={final.answerShown}
          />
        ) : (
          <p>Each name taking part writes down a bet, from $0 to their score. Open the clue once every bet is written.</p>
        )}
      </section>
      <section>
        <ul className="host-final">
          {final.participants.map((player, place) => {
            const mark = final.marks[place]
            return (
              <li key={player}>
                <strong>{nameOf(player)}</strong>
                <span>
                  {mark
                    ? `${mark.isRight ? 'Right' : 'Wrong'}, bet ${money(mark.bet)}`
                    : `Can bet up to ${money(state.scores[player] ?? 0)}`}
                </span>
              </li>
            )
          })}
        </ul>
        {!final.isOpen && (
          <button
            className="primary"
            onClick={() => onStep({ type: 'open-final', isHostPlaying: game.isHostPlaying })}
          >
            Open the final clue
          </button>
        )}
        {final.isOpen && !final.answerShown && (
          <>
            <CountdownControl countdown={game.countdown} seconds={FINAL_COUNTDOWN_SECONDS} onStart={onCountDown} />
            <button className="primary" onClick={() => onStep({ type: 'show' })}>
              All papers are in, show the answer
            </button>
          </>
        )}
        {next !== undefined && (
          <BetForm
            key={next}
            name={nameOf(next)}
            min={0}
            max={state.scores[next] ?? 0}
            input={input}
            actions={[true, false].map(isRight => ({
              label: isRight ? 'Right' : 'Wrong',
              className: isRight ? 'right' : 'wrong',
              onBet: bet => onStep({ type: 'mark-final', player: next, bet, isRight }),
            }))}
          />
        )}
        {final.answerShown && next === undefined && (
          <button ref={winnerButton} className="primary" onClick={() => onStep({ type: 'close' })}>
            Show the winner
          </button>
        )}
      </section>
    </div>
  )
}
