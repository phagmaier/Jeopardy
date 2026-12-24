import { useRef } from 'react'
import { type GameState, type Step, isLastBoard } from '../game/game.ts'
import { useFocusWhenLost } from './useFocusWhenLost.ts'

type Props = { state: GameState; step: number; onStep: (step: Step) => void }

export function BetweenBoards({ state, step, onStep }: Props) {
  const button = useRef<HTMLButtonElement>(null)
  useFocusWhenLost(button, step)
  const isFinalNext = isLastBoard(state)
  const isFinalSkipped = isFinalNext && state.scores.every(score => score <= 0)
  const nextUp = isFinalSkipped
    ? 'Nobody has more than $0, so there’s no final clue.'
    : isFinalNext
      ? 'The final clue is next. Correct any score now, because only names with more than $0 take part.'
      : 'The second board is next, with every value doubled.'
  const label = isFinalSkipped ? 'Show the winner' : isFinalNext ? 'Show the final category' : 'Start the second board'

  return (
    <>
      <h1>The {isFinalNext ? 'second' : 'first'} board is finished</h1>
      <p>{nextUp}</p>
      <button ref={button} className="primary" onClick={() => onStep({ type: 'advance' })}>
        {label}
      </button>
    </>
  )
}
