import type { CSSProperties } from 'react'
import { PlayerFace } from '../PlayerFace.tsx'
import { money } from '../game/money.ts'
import { SHORT_PLACES } from '../game/places.ts'
import { standingsOf } from '../game/standings.ts'

export function Podium({ players, scores }: { players: string[]; scores: number[] }) {
  return (
    <ol className="podium" aria-label="Final standings">
      {standingsOf(scores).map(({ player, score, place }) => (
        <li key={player} className={place === 1 ? 'first' : undefined} style={{ '--place': place } as CSSProperties}>
          <PlayerFace player={player} />
          <span className="podium-name">{players[player]}</span>
          <div className="podium-step">
            <span>{SHORT_PLACES[place - 1]}</span>
            <strong>{money(score)}</strong>
          </div>
        </li>
      ))}
    </ol>
  )
}
