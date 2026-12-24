import { useEffect } from 'react'
import { type OpenClue, canBuzz } from '../../src/game/game.ts'
import { PLACES } from '../../src/game/places.ts'

type Props = { open: OpenClue; players: string[]; player: number; isConnected: boolean; onBuzz: () => void }

function labelFor({ open, players, player, isConnected }: Props): string {
  const { dailyDouble, buzzed, missed, locked, buzzersOpened } = open
  if (!isConnected) return 'Reconnecting…'
  if (dailyDouble) return dailyDouble.player === player ? 'Say your answer' : `Only ${players[dailyDouble.player]} answers`
  if (buzzed === player) return 'You’re in! Say your answer'
  if (buzzed !== null) return `${players[buzzed]} buzzed in`
  if (missed.includes(player)) return 'You’ve had your turn'
  if (locked.includes(player)) return `Locked in ${PLACES[locked.indexOf(player)]}. Say your answer`
  return buzzersOpened ? 'Buzz' : 'Wait for the buzzers'
}

export function Buzzer(props: Props) {
  const { open, player, isConnected, onBuzz } = props
  const isReady = isConnected && canBuzz(open, player)
  const isAnswering = open.buzzed === player || open.locked.includes(player) || open.dailyDouble?.player === player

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
        className={isAnswering ? 'buzzer answering' : 'buzzer'}
        disabled={!isReady}
        onPointerDown={event => {
          if (isReady && event.button === 0) onBuzz()
        }}
        onClick={event => {
          if (isReady && event.detail === 0) onBuzz()
        }}
      >
        {labelFor(props)}
        {isReady && <small className="key-hint">or press Space</small>}
      </button>
    </div>
  )
}
