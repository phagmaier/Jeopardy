import type { OpenClue } from './game/game.ts'
import { useSecondsLeft } from './useSecondsLeft.ts'

export function BuzzerStatus({ open, players }: { open: OpenClue; players: string[] }) {
  const secondsToOpen = useSecondsLeft(open.buzzersOpenAt ?? 0)
  if (open.buzzed !== null) return `${players[open.buzzed]} buzzed in`
  return secondsToOpen > 0 ? `Buzzers open in ${secondsToOpen}` : 'Buzzers open'
}
