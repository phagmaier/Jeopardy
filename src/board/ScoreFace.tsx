import type { Look } from '../game/looks.ts'
import type { Mood } from '../game/moods.ts'
import { PlayerFace } from '../PlayerFace.tsx'

export function ScoreFace({ look, mood, isLeading }: { look: Look; mood: Mood; isLeading: boolean }) {
  return (
    <span className="score-face">
      <PlayerFace look={look} mood={mood} />
      {isLeading && (
        <svg className="crown" role="img" aria-label="In the lead" viewBox="0 0 30 19" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M4 17 1.5 5l7.5 5L15 1.5 21 10l7.5-5L26 17Z" fill="#ffcf3e" />
        </svg>
      )}
    </span>
  )
}
