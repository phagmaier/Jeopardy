import { type OpenClue, namesThatCanBuzz } from './game/game.ts'
import { useSecondsLeft } from './useSecondsLeft.ts'

const NAMES_THAT_FIT = 2

function statusWhileOpen(open: OpenClue, players: string[]): string {
  const names = namesThatCanBuzz(open, players)
  if (names.length === 0) return 'Everyone has locked in'
  if (open.missed.length === 0) return 'Buzzers open'
  return names.length > NAMES_THAT_FIT ? 'Buzzers open to steal' : `${names.join(' or ')} can steal`
}

export function BuzzerStatus({ open, players }: { open: OpenClue; players: string[] }) {
  const secondsToOpen = useSecondsLeft(open.buzzersOpenAt ?? 0)
  if (open.buzzed !== null) {
    return <span className="answering-name"><strong>{players[open.buzzed]}</strong> buzzed in</span>
  }
  return secondsToOpen > 0 ? `Buzzers open in ${secondsToOpen}` : statusWhileOpen(open, players)
}
