import { useEffect } from 'react'
import { type OpenClue, canBuzzOnceOpen, canSteal, speakerIn, waitingToSpeak } from '../../src/game/game.ts'
import { useSecondsLeft } from '../../src/useSecondsLeft.ts'

type Props = { open: OpenClue; players: string[]; player: number; isConnected: boolean; onBuzz: () => void }

function queueLabel(open: OpenClue, player: number): string {
  if (speakerIn(open) === player) return 'Your turn. Say your answer'
  const place = waitingToSpeak(open).indexOf(player)
  if (place < 0) return 'You’ve answered'
  return place === 0 ? 'Wait. You answer next' : `Wait. ${place + 1} names answer before you`
}

function labelFor({ open, players, player, isConnected }: Props, secondsToOpen: number): string {
  const { dailyDouble, buzzed, missed, locked, buzzersOpenAt } = open
  if (!isConnected) return 'Reconnecting…'
  if (dailyDouble) return dailyDouble.player === player ? 'Say your answer' : `Only ${players[dailyDouble.player]} answers`
  if (buzzed === player) return 'You’re in! Say your answer'
  if (buzzed !== null) return `${players[buzzed]} buzzed in`
  if (missed.includes(player)) return 'You’ve had your turn'
  if (locked.includes(player)) return queueLabel(open, player)
  if (buzzersOpenAt === null) return 'Wait for the host'
  return secondsToOpen > 0 ? `Buzzers open in ${secondsToOpen}` : 'Buzz'
}

function noteFor({ open, player }: Props, isOvertime: boolean): string {
  if (isOvertime) return 'Overtime. The host decides'
  return canSteal(open, player) ? 'You can steal' : ''
}

export function Buzzer(props: Props) {
  const { open, player, isConnected, onBuzz } = props
  const secondsToOpen = useSecondsLeft(open.buzzersOpenAt ?? 0)
  const isOvertime = useSecondsLeft(open.endsAt ?? 0) <= 0 && open.endsAt !== null
  const isReady = isConnected && canBuzzOnceOpen(open, player) && secondsToOpen <= 0
  const isAnswering = speakerIn(open) === player || open.dailyDouble?.player === player
  const isWaiting = waitingToSpeak(open).includes(player)

  useEffect(() => {
    const buzzOnSpace = (event: KeyboardEvent) => {
      if (event.key !== ' ') return
      event.preventDefault()
      if (isReady && !event.repeat) onBuzz()
    }
    addEventListener('keydown', buzzOnSpace)
    return () => removeEventListener('keydown', buzzOnSpace)
  }, [isReady, onBuzz])

  return (
    <div className="buzzer-area" aria-live="polite">
      <button
        type="button"
        className={isAnswering ? 'buzzer answering' : isWaiting ? 'buzzer waiting' : 'buzzer'}
        disabled={!isReady}
        onPointerDown={event => {
          if (isReady && event.button === 0) onBuzz()
        }}
        onClick={event => {
          if (isReady && event.detail === 0) onBuzz()
        }}
      >
        {labelFor(props, secondsToOpen)}
        {isReady && <small className="buzzer-note">{noteFor(props, isOvertime)}</small>}
        {isReady && <small className="key-hint">or press Space</small>}
      </button>
    </div>
  )
}
