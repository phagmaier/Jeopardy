import { Star } from './Star.tsx'
import { whenAnimationEnds } from './whenAnimationEnds.ts'

export function SecondBoardBanner({ onEnd }: { onEnd: () => void }) {
  return (
    <p className="second-board-banner" role="status" onAnimationEnd={whenAnimationEnds(onEnd)}>
      <Star /> Values doubled <Star />
    </p>
  )
}
