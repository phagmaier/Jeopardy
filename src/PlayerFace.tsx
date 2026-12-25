import type { ReactNode } from 'react'
import type { Avatar, Look, LookColor } from './game/looks.ts'
import type { Mood } from './game/moods.ts'

export const FACE_COLORS: Record<LookColor, string> = {
  violet: '#bba7ff',
  mint: '#61e1bc',
  pink: '#ff9bb0',
  yellow: '#ffcf44',
  blue: '#88caff',
  orange: '#ffac71',
  lime: '#c5e85a',
  red: '#ff6f61',
  white: '#fffaf0',
  brown: '#c79a76',
}

type Eye = 'open' | 'closed'
type Drawing = { left?: Eye; right?: Eye; isGrinning?: boolean; size?: number; middle?: number; head?: ReactNode; ears?: ReactNode; marks?: ReactNode }

const roundHead = <circle cx="20" cy="20" r="18" />
const boxHead = <rect x="2" y="4" width="36" height="33" rx="8" />
const freckles = <path d="M8.5 21.5h.1m2.9 2h.1m17-2h.1m2.7 2h.1" strokeWidth="2.6" />
const whiskers = <path d="M3 21l5.5 1M3.5 27l5-1M37 21l-5.5 1M36.5 27l-5-1" strokeWidth="1.9" />
const dogEars = 'M12 6C3 3 0 13 1.5 25c.5 4 5 4 7 0ZM28 6c9-3 12 7 10.5 19-.5 4-5 4-7 0Z'
const maneAngles = Array.from({ length: 12 }, (_, index) => (index * Math.PI) / 6)

const DRAWINGS: Record<Avatar, Drawing> = {
  smiley: {},
  winker: { left: 'closed', isGrinning: true },
  charmer: { right: 'closed' },
  laugher: { isGrinning: true },
  dreamer: { left: 'closed', right: 'closed' },
  freckles: { isGrinning: true, marks: freckles },
  cat: { size: .84, middle: 23, marks: whiskers, ears: <path d="M6 19 5.5 3.5 18 9ZM34 19l.5-15.5L22 9Z" /> },
  bear: { size: .84, middle: 23, isGrinning: true, ears: <><circle cx="8.5" cy="9.5" r="6" /><circle cx="31.5" cy="9.5" r="6" /></> },
  rabbit: { size: .7, middle: 26, ears: <><ellipse cx="13.5" cy="10" rx="4" ry="8.7" /><ellipse cx="26.5" cy="10" rx="4" ry="8.7" /></> },
  dog: { size: .84, middle: 21, ears: <><path d={dogEars} /><path d={dogEars} fill="#21193959" /></> },
  lion: {
    size: .74,
    middle: 20,
    isGrinning: true,
    ears: maneAngles.map(angle => <circle key={angle} cx={20 + 13.5 * Math.cos(angle)} cy={20 + 13.5 * Math.sin(angle)} r="4.7" />),
  },
  robot: { size: .84, middle: 22.5, head: boxHead, ears: <><path d="M20 10V5" /><circle cx="20" cy="3.7" r="2.3" /></> },
}

const EYES = {
  left: { open: <path d="M14 14v4" strokeWidth="3.5" />, closed: <path d="M10 17q3-6 6 0" /> },
  right: { open: <path d="M26 14v4" strokeWidth="3.5" />, closed: <path d="M24 17q3-6 6 0" /> },
}
const smile = <path d="M13 24q7 9 14 0" />
const grin = <path d="M14 23h12c-1 9-11 9-12 0Z" fill="currentColor" />

const EXPRESSIONS: Record<Exclude<Mood, 'calm'>, ReactNode> = {
  happy: <>{EYES.left.closed}{EYES.right.closed}{grin}</>,
  nervous: (
    <>
      <g fill="white" strokeWidth="1.9"><circle cx="13.5" cy="16" r="4" /><circle cx="26.5" cy="16" r="4" /></g>
      <path d="M13.5 16h.1m12.9 0h.1" strokeWidth="3" />
      <path d="M12 27q2.7-4 5.3 0t5.3 0 5.3 0" />
      <path d="M34 4c3.5 4.5 3.3 7.5 0 7.5S30.5 8.5 34 4Z" fill="#d9f0ff" strokeWidth="1.7" />
    </>
  ),
  disappointed: (
    <>
      <path d="M9.5 14.5 16 11m8 0 6.5 3.5" />
      <path d="M14 17.5v2.5M26 17.5v2.5" strokeWidth="3.5" />
      <path d="M13.5 30q6.5-7 13 0" />
    </>
  ),
}

export function PlayerFace({ look, mood = 'calm' }: { look: Look; mood?: Mood }) {
  const { left = 'open', right = 'open', isGrinning, size = 1, middle = 20, head = roundHead, ears, marks } = DRAWINGS[look.avatar]
  return (
    <svg className="face" aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
      <g fill={FACE_COLORS[look.color]} strokeLinejoin="round">{ears}</g>
      <g transform={`translate(${20 - 20 * size} ${middle - 20 * size}) scale(${size})`} strokeWidth={2.3 / size ** .5}>
        <g fill={FACE_COLORS[look.color]}>{head}</g>
        {marks}
        {mood === 'calm' ? <>{EYES.left[left]}{EYES.right[right]}{isGrinning ? grin : smile}</> : EXPRESSIONS[mood]}
      </g>
    </svg>
  )
}
