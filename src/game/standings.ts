export type Standing = { player: number; score: number; place: number }

export const standingsOf = (scores: number[]): Standing[] =>
  scores
    .map((score, player) => ({ player, score, place: 1 + scores.filter(other => other > score).length }))
    .sort((one, other) => one.place - other.place)
