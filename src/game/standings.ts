export type Standing = { player: number; score: number; place: number }

export const standingsOf = (scores: number[]): Standing[] =>
  scores
    .map((score, player) => ({ player, score, place: 1 + scores.filter(other => other > score).length }))
    .sort((one, other) => one.place - other.place)

export function leadersOf(scores: number[]): number[] {
  const leaders = standingsOf(scores).filter(({ place }) => place === 1)
  return leaders.length === scores.length ? [] : leaders.map(({ player }) => player)
}
