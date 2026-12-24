import { pictureUrl } from '../bank/bank.ts'
import type { Clue } from '../bank/format.ts'

export function ClueText({ gameNumber, clue }: { gameNumber: number; clue: Clue }) {
  const { text, picture } = clue
  if (!picture) return <h1>{text}</h1>
  return (
    <div className="board-pictured">
      <h1>{text}</h1>
      <img src={pictureUrl(gameNumber, picture.file)} alt={picture.description} />
    </div>
  )
}
