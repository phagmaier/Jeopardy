import type { RefObject } from 'react'
import type { OpenClue, Step } from '../game/game.ts'
import { MarkButtons } from './MarkButtons.tsx'

type Props = {
  players: string[]
  open: OpenClue
  stake: number
  nextButton: RefObject<HTMLButtonElement | null>
  onStep: (step: Step) => void
}

export function MarkControls({ players, open, stake, nextButton, onStep }: Props) {
  const outcome = (player: number) => {
    if (open.winner === player) return 'Right'
    if (open.missed.includes(player)) return 'Wrong'
    return ''
  }

  return (
    <>
      {players.map((name, player) =>
        open.bettor === null || open.bettor === player ? (
          <div key={name} className="host-player">
            <span>{name}</span>
            <span>{outcome(player)}</span>
            <MarkButtons name={name} player={player} open={open} stake={stake} onStep={onStep} />
          </div>
        ) : null,
      )}
      {open.answerShown ? (
        <button ref={nextButton} className="primary" onClick={() => onStep({ type: 'close' })}>
          Back to the board
        </button>
      ) : (
        open.bettor === null && (
          <button onClick={() => onStep({ type: 'nobody' })}>Nobody got it, show the answer</button>
        )
      )}
    </>
  )
}
