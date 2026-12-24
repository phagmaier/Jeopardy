import { money } from '../game/money.ts'
import { FittedText } from './FittedText.tsx'

const ROOMY_PLAYERS = 4

export function ScoresOnBoard({ players, scores }: { players: string[]; scores: number[] }) {
  return (
    <ul className={players.length > ROOMY_PLAYERS ? 'board-scores crowded' : 'board-scores'}>
      {players.map((name, player) => {
        const score = scores[player] ?? 0
        return (
          <li key={name}>
            <FittedText text={name} />
            <strong className={score < 0 ? 'negative' : undefined}>
              <FittedText text={money(score)} />
            </strong>
          </li>
        )
      })}
    </ul>
  )
}
