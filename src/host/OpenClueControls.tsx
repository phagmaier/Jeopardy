import { useRef } from 'react'
import { clueAt } from '../clues/placeholderBoard.ts'
import { type GameState, type OpenClue, type Step, canAnswer, clueValue } from '../game/game.ts'
import { money } from '../game/money.ts'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = { players: string[]; state: GameState; open: OpenClue; step: number; onStep: (step: Step) => void }

export function OpenClueControls({ players, state, open, step, onStep }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const backButton = useRef<HTMLButtonElement>(null)
  useFocusWhenLost(open.answerShown ? backButton : heading, step)

  const { title, text, answer } = clueAt(open)
  const value = clueValue(open.row)
  const outcome = (player: number) => {
    if (open.winner === player) return 'Right'
    if (open.missed.includes(player)) return 'Wrong'
    return ''
  }

  return (
    <div className="host-clue">
      <section>
        <h1 ref={heading} tabIndex={-1}>
          {title}, {money(value)}
        </h1>
        <p className="host-clue-text">{text}</p>
        <p>
          Answer: <strong>{answer}</strong>
        </p>
        <p>{open.answerShown ? 'The board shows the answer.' : 'The board doesn’t show the answer yet.'}</p>
      </section>
      <section>
        {players.map((name, player) => (
          <div key={name} className="host-player">
            <span>{name}</span>
            <span>{outcome(player)}</span>
            <button
              aria-label={`${name} is right, add ${money(value)}`}
              disabled={!canAnswer(state, player)}
              onClick={() => onStep({ type: 'right', player })}
            >
              Right +{money(value)}
            </button>
            <button
              aria-label={`${name} is wrong, subtract ${money(value)}`}
              disabled={!canAnswer(state, player)}
              onClick={() => onStep({ type: 'wrong', player })}
            >
              Wrong {money(-value)}
            </button>
          </div>
        ))}
        {open.answerShown ? (
          <button ref={backButton} onClick={() => onStep({ type: 'close' })}>
            Back to the board
          </button>
        ) : (
          <button onClick={() => onStep({ type: 'nobody' })}>Nobody got it, show the answer</button>
        )}
      </section>
    </div>
  )
}
