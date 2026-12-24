import { PictureCredit } from '../PictureCredit.tsx'
import type { ClueContent } from '../game/view.ts'

export function HostClue({ content: { text, picture } }: { content: ClueContent }) {
  return (
    <div className={picture ? 'host-clue-body pictured' : 'host-clue-body'}>
      <p className="host-clue-text">{text}</p>
      {picture && <img src={picture.url} alt={picture.description} />}
      {picture?.credit && <PictureCredit credit={picture.credit} />}
    </div>
  )
}
