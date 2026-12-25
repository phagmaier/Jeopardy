import type { Award, AwardKind } from './game/awards.ts'
import { money } from './game/money.ts'
import { sharingClass } from './sharingClass.ts'

const TITLES: Record<AwardKind, string> = {
  'most-correct': 'Most correct',
  'longest-streak': 'Longest streak',
  'biggest-comeback': 'Biggest comeback',
  'biggest-bet': 'Biggest bet won',
  'best-category': 'Best category',
  'fastest-buzz': 'Fastest buzz',
}

function featOf({ kind, amount, category }: Award): string {
  switch (kind) {
    case 'most-correct':
      return `${amount} right`
    case 'longest-streak':
      return `${amount} in a row`
    case 'biggest-comeback':
      return `Up ${money(amount)}`
    case 'biggest-bet':
      return money(amount)
    case 'best-category':
      return `${amount} right in ${category ?? 'one category'}`
    case 'fastest-buzz':
      return `${(amount / 1000).toFixed(2)} seconds`
  }
}

export function Awards({ awards, players }: { awards: Award[]; players: string[] }) {
  if (awards.length === 0) return null
  const namesOf = (winners: number[]) =>
    winners.length > 2 && winners.length === players.length ? 'Everyone' : winners.map(player => players[player]).join(' & ')
  return (
    <ul className="awards" aria-label="Awards">
      {awards.map(award => (
        <li key={award.kind}>
          <span className="award-title">{TITLES[award.kind]}</span>
          <strong className={sharingClass(award.players)}>{namesOf(award.players)}</strong>
          <span>{featOf(award)}</span>
        </li>
      ))}
    </ul>
  )
}
