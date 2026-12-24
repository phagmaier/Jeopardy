import type { RefObject } from 'react'
import type { OpenClue, Step } from '../game/game.ts'
import { MarkButtons } from './MarkButtons.tsx'

type Props = {
  players: string[]
  open: OpenClue
  nextButton: RefObject<HTMLButtonElement | null>
  onStep: (step: Step) => void
}

export function MarkControls({ players, open, nextButton, onStep }: Props) {
  const outcome = (player: number) => {
    if (open.winner === player) return 'Right'
    if (open.missed.includes(player)) return 'Wrong'
    return ''
  }

  return (
    <>
      {players.map((name, player) => (
        <div key={name} className="host-player">
          <span>{name}</span>
          <span>{outcome(player)}</span>
          <MarkButtons name={name} player={player} open={open} onStep={onStep} />
        </div>
      ))}
      {open.answerShown ? (
        <button ref={nextButton} onClick={() => onStep({ type: 'close' })}>
          Back to the board
        </button>
      ) : (
        <button onClick={() => onStep({ type: 'nobody' })}>Nobody got it, show the answer</button>
      )}
    </>
  )
}
