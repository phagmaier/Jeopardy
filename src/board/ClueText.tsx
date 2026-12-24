import { PictureCredit } from '../PictureCredit.tsx'
import type { ClueContent } from '../game/view.ts'

export function ClueText({ content: { text, picture } }: { content: ClueContent }) {
  if (!picture) return <h1>{text}</h1>
  return (
    <div className="board-pictured">
      <h1>{text}</h1>
      <img src={picture.url} alt={picture.description} />
      {picture.credit && <PictureCredit credit={picture.credit} />}
    </div>
  )
}
