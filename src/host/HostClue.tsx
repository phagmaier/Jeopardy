import { pictureUrl } from '../bank/bank.ts'
import type { Clue } from '../bank/format.ts'

export function HostClue({ gameNumber, clue }: { gameNumber: number; clue: Clue }) {
  const { text, picture } = clue
  return (
    <div className={picture ? 'host-clue-body pictured' : 'host-clue-body'}>
      <p className="host-clue-text">{text}</p>
      {picture && <img src={pictureUrl(gameNumber, picture.file)} alt={picture.description} />}
    </div>
  )
}
