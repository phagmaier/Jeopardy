import type { RefObject } from 'react'
import { type OpenClue, type Step, canClose, canLockIn, nextToMark } from '../game/game.ts'
import { MarkButtons } from './MarkButtons.tsx'

const PLACES = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']

type Props = {
  players: string[]
  open: OpenClue
  stake: number
  nextButton: RefObject<HTMLButtonElement | null>
  onStep: (step: Step) => void
}

export function LockInControls({ players, open, stake, nextButton, onStep }: Props) {
  const next = nextToMark(open)
  const outcome = (player: number) => {
    if (open.winner === player) return ', right'
    if (open.missed.includes(player)) return ', wrong'
    if (open.winner !== null) return ', not scored'
    return ''
  }

  return (
    <>
      {players.map((name, player) => {
        if (open.bettor !== null && open.bettor !== player) return null
        const place = open.bettor === null ? PLACES[open.locked.indexOf(player)] : undefined
        return (
          <div key={name} className="host-player locking">
            <span className="host-player-name">
              {name}
              {place && (
                <small>
                  Answered {place}
                  {outcome(player)}
                </small>
              )}
            </span>
            {!open.answerShown && open.bettor === null && (
              <button
                aria-label={`Lock in ${name}’s answer`}
                disabled={!canLockIn(open, player)}
                onClick={() => onStep({ type: 'lock', player })}
              >
                Lock in answer
              </button>
            )}
            {player === next && (
              <MarkButtons
                name={name}
                player={player}
                open={open}
                stake={stake}
                rightButton={nextButton}
                onStep={onStep}
              />
            )}
          </div>
        )
      })}
      {open.answerShown ? (
        <button
          ref={next === undefined ? nextButton : undefined}
          className="primary"
          disabled={!canClose(open)}
          onClick={() => onStep({ type: 'close' })}
        >
          Back to the board
        </button>
      ) : (
        <button className="primary" onClick={() => onStep({ type: 'show' })}>Show the answer</button>
      )}
    </>
  )
}
