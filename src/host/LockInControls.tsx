import type { RefObject } from 'react'
import { type OpenClue, type Move, canClose, canLockIn, nextToMark, speakerIn, waitingToSpeak } from '../game/game.ts'
import { PLACES } from '../game/places.ts'
import { MarkButtons } from './MarkButtons.tsx'

type Props = {
  players: string[]
  open: OpenClue
  hasBuzzers: boolean
  isWaitingForBuzzers: boolean
  isAnswerComing: boolean
  nextButton: RefObject<HTMLButtonElement | null>
  onMove: (move: Move) => void
}

export function LockInControls({ players, open, hasBuzzers, isWaitingForBuzzers, isAnswerComing, nextButton, onMove }: Props) {
  const next = nextToMark(open)
  const outcome = (player: number) => {
    if (open.winner === player) return ', right'
    if (open.missed.includes(player)) return ', wrong'
    if (open.winner !== null) return ', not scored'
    return ''
  }
  const speaker = hasBuzzers ? speakerIn(open) : undefined
  const waiting = hasBuzzers ? waitingToSpeak(open) : []
  const turn = (player: number, place: string) => {
    if (speaker === player) return 'Answering now'
    if (waiting.includes(player)) return `Answers ${place}`
    const hasSpoken = !hasBuzzers || open.locked.indexOf(player) <= open.turnsTaken
    return `${hasSpoken ? 'Answered' : 'Locked in'} ${place}${outcome(player)}`
  }

  return (
    <>
      {players.map((name, player) => {
        const place = PLACES[open.locked.indexOf(player)]
        return (
          <div key={name} className={speaker === player ? 'host-player locking buzzed' : 'host-player locking'}>
            <span className="host-player-name">
              {name}
              {place && (
                <small>{turn(player, place)}</small>
              )}
            </span>
            {speaker === player && waiting.length > 0 ? (
              <button aria-label={`${name} has answered. ${players[waiting[0]!]} answers next`} onClick={() => onMove({ type: 'next-speaker' })}>
                Next answer
              </button>
            ) : !open.answerShown && (
              <button
                aria-label={`Lock in ${name}’s answer`}
                disabled={isWaitingForBuzzers || !canLockIn(open, player)}
                onClick={() => onMove({ type: 'lock', player })}
              >
                Lock in answer
              </button>
            )}
            {player === next && !isAnswerComing && (
              <MarkButtons name={name} player={player} open={open} rightButton={nextButton} onMove={onMove} />
            )}
          </div>
        )
      })}
      {open.answerShown ? (
        <button
          ref={next === undefined ? nextButton : undefined}
          disabled={isAnswerComing || !canClose(open)}
          onClick={() => onMove({ type: 'close' })}
        >
          Back to the board
        </button>
      ) : (
        <button onClick={() => onMove({ type: 'show' })}>Show the answer</button>
      )}
    </>
  )
}
