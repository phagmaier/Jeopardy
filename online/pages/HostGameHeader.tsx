import type { PlayerView } from '../room/room.ts'
import { OpenBoardButton } from './OpenBoardButton.tsx'

const NAMES_THAT_FIT = 2

function connectionSummary(players: PlayerView[]): string {
  const lost = players.filter(({ devices, connected }) => devices > 0 && connected === 0).map(({ name }) => name)
  if (lost.length === 0) return 'Everyone connected'
  return `${lost.length > NAMES_THAT_FIT ? `${lost.length} names` : lost.join(' and ')} disconnected`
}

export function HostGameHeader({ code, players }: { code: string; players: PlayerView[] }) {
  const summary = connectionSummary(players)
  return (
    <>
      <span>Game code <strong className="header-code">{code}</strong></span>
      <span role="status" className={summary === 'Everyone connected' ? 'connected' : ''}>{summary}</span>
      <OpenBoardButton code={code} />
    </>
  )
}
