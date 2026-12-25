import { type OpenClue, namesThatCanBuzz, speakerIn, waitingToSpeak } from './game/game.ts'
import { useSecondsLeft } from './useSecondsLeft.ts'

const NAMES_THAT_FIT = 2

function statusWhileOpen(open: OpenClue, players: string[]): string {
  const names = namesThatCanBuzz(open, players)
  if (open.missed.length === 0) return 'Buzzers open'
  return names.length > NAMES_THAT_FIT ? 'Buzzers open to steal' : `${names.join(' or ')} can steal`
}

function queueAfterSpeaker(open: OpenClue, players: string[]): string {
  const waiting = waitingToSpeak(open).map(player => players[player])
  const others = waiting.length - NAMES_THAT_FIT
  const queue = waiting.slice(0, NAMES_THAT_FIT).join(', then ') + (others > 0 ? ` and ${others} more` : '')
  const isEveryoneIn = open.isHostPlaying && namesThatCanBuzz(open, players).length === 0
  return [queue && `Next: ${queue}`, isEveryoneIn && 'Everyone is in'].filter(Boolean).join(' · ')
}

export function BuzzerStatus({ open, players }: { open: OpenClue; players: string[] }) {
  const secondsToOpen = useSecondsLeft(open.buzzersOpenAt ?? 0)
  const speaker = speakerIn(open)
  if (speaker === undefined) return secondsToOpen > 0 ? `Buzzers open in ${secondsToOpen}` : statusWhileOpen(open, players)
  return (
    <>
      <span className="answering-name">
        <strong>{players[speaker]}</strong> {open.isHostPlaying ? 'is answering' : 'buzzed in'}
      </span>
      <span className="answer-queue">{queueAfterSpeaker(open, players)}</span>
    </>
  )
}
