import type { Move, OpenClue } from '../game/game.ts'

type Props = { players: string[]; open: OpenClue; onMove: (move: Move) => void }

export function BuzzerControls({ players, open, onMove }: Props) {
  if (!open.buzzersOpened) return <button onClick={() => onMove({ type: 'open-buzzers' })}>Open the buzzers</button>
  return <strong role="status">{open.buzzed === null ? 'Buzzers open' : `${players[open.buzzed]} buzzed in`}</strong>
}
