import type { Final } from './game/game.ts'
import { money } from './game/money.ts'
import { sharingClass } from './sharingClass.ts'

type Props = { final: Extract<Final, { phase: 'result' }>; players: string[]; scores: number[] }

export function Result({ final, players, scores }: Props) {
  const { winners, skipped } = final
  return (
    <section className="result" role="status">
      <p>{winners.length === 1 ? 'Winner' : 'Shared win'} · {money(scores[winners[0]!]!)}</p>
      <h1 className={sharingClass(winners)}>{winners.map(player => players[player]).join(' & ')}</h1>
      {skipped && <p>Final clue skipped. No score above $0.</p>}
    </section>
  )
}
