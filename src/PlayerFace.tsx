const colors = ['#bba7ff', '#61e1bc', '#ff9bb0', '#ffcf44', '#88caff', '#ffac71']

export function PlayerFace({ player }: { player: number }) {
  return (
    <svg className="face" aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
      <circle cx="20" cy="20" r="18" fill={colors[player]} />
      {player === 1 || player === 4 ? <path d="M10 17q3-6 6 0" /> : <path d="M14 14v4" strokeWidth="3.5" />}
      {player === 2 || player === 4 ? <path d="M24 17q3-6 6 0" /> : <path d="M26 14v4" strokeWidth="3.5" />}
      {player % 2 === 0 ? <path d="M13 24q7 9 14 0" /> : <path d="M14 23h12c-1 9-11 9-12 0Z" fill="currentColor" />}
    </svg>
  )
}
