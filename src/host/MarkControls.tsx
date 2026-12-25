import type { RefObject } from 'react'
import { type OpenClue, type Move, canSteal } from '../game/game.ts'
import { MarkButtons } from './MarkButtons.tsx'

type Props = {
  players: string[]
  open: OpenClue
  isAnswerComing: boolean
  nextButton: RefObject<HTMLButtonElement | null>
  onMove: (move: Move) => void
}

export function MarkControls({ players, open, isAnswerComing, nextButton, onMove }: Props) {
  const outcome = (player: number) => {
    if (open.winner === player) return 'Right'
    if (open.missed.includes(player)) return 'Wrong'
    if (open.buzzed === player) return 'Buzzed in'
    return canSteal(open, player) ? 'Can steal' : ''
  }

  return (
    <>
      {players.map((name, player) => (
        <div key={name} className={open.buzzed === player ? 'host-player buzzed' : 'host-player'}>
          <span>{name}</span>
          <span>{outcome(player)}</span>
          <MarkButtons name={name} player={player} open={open} onMove={onMove} />
        </div>
      ))}
      {open.answerShown ? (
        <button ref={nextButton} disabled={isAnswerComing} onClick={() => onMove({ type: 'close' })}>
          Back to the board
        </button>
      ) : (
        <button onClick={() => onMove({ type: 'nobody' })}>Nobody got it, show the answer</button>
      )}
    </>
  )
}
