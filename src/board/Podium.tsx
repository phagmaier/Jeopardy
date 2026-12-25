import type { CSSProperties } from 'react'
import { PlayerFace } from '../PlayerFace.tsx'
import { money } from '../game/money.ts'
import { moodOf } from '../game/moods.ts'
import { SHORT_PLACES } from '../game/places.ts'
import { standingsOf } from '../game/standings.ts'
import type { GameView } from '../game/view.ts'

export function Podium({ view: { players, looks, state } }: { view: GameView }) {
  return (
    <ol className="podium" aria-label="Final standings">
      {standingsOf(state.scores).map(({ player, score, place }) => (
        <li key={player} className={place === 1 ? 'first' : undefined} style={{ '--place': place } as CSSProperties}>
          <PlayerFace look={looks[player]!} mood={moodOf(state, player)} />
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
