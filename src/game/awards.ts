import { type Game, type GameState, statesOf } from './game.ts'

export type AwardKind = 'most-correct' | 'longest-streak' | 'biggest-comeback' | 'biggest-bet' | 'best-category' | 'fastest-buzz'
export type Award = { kind: AwardKind; players: number[]; amount: number; category: string | null }

export type Answer = { player: number; isRight: boolean; bet: number | null; category: string | null }
type Feat = { player: number; amount: number; category?: string }

const MIN_STREAK = 2
const MIN_IN_CATEGORY = 2

const betOn = ({ open, final }: GameState) =>
  open ? open.dailyDouble?.bet ?? null : final?.phase === 'marking' ? final.bet : null

export function answersIn(states: GameState[], categories: string[][]): Answer[] {
  return states.slice(1).flatMap(({ mark }, index) => {
    if (!mark) return []
    const before = states[index]!
    const { open } = before
    return [{
      player: mark.player,
      isRight: mark.isRight,
      bet: betOn(before),
      category: open ? categories[open.board]![open.category]! : null,
    }]
  })
}

function longestStreak(answers: Answer[]): number {
  let longest = 0
  let current = 0
  for (const { isRight } of answers) {
    current = isRight ? current + 1 : 0
    longest = Math.max(longest, current)
  }
  return longest
}

function bestCategory(answers: Answer[]): Omit<Feat, 'player'> {
  const counts = new Map<string, number>()
  for (const { isRight, category } of answers) {
    if (isRight && category !== null) counts.set(category, (counts.get(category) ?? 0) + 1)
  }
  const [category, amount] = [...counts].reduce((best, next) => (next[1] > best[1] ? next : best), ['', 0])
  return { amount, category }
}

const isBehind = (scores: number[], player: number) => {
  const score = scores[player]!
  return score < 0 || (score === Math.min(...scores) && score < Math.max(...scores))
}

function comeback(states: GameState[], player: number): number {
  let earned = 0
  const moments = states.map(({ mark, scores }, index) => {
    if (mark) earned += scores[player]! - (states[index - 1]?.scores[player] ?? 0)
    return { earned, isBehind: isBehind(scores, player) }
  })
  const lowest = Math.min(...moments.map(moment => moment.earned))
  return moments.some(moment => moment.isBehind && moment.earned === lowest) ? earned - lowest : 0
}

function correctBuzzTimes({ steps }: Game, states: GameState[]): Feat[] {
  let openedAt: number | null = null
  let times: (number | null)[] = []
  return steps.flatMap((step, index) => {
    const { open } = states[index]!
    if (step.type === 'open') {
      openedAt = states[index + 1]!.open?.buzzersOpenAt ?? null
      times = []
    }
    if (step.type === 'wrong' && open?.buzzed === step.player) openedAt = step.markedAt ?? null
    if (step.type === 'buzz') {
      times[step.player] = openedAt === null || step.buzzedAt === undefined ? null : step.buzzedAt - openedAt
    }
    const time = open && step.type === 'right' ? times[step.player] ?? null : null
    return step.type === 'right' && time !== null ? [{ player: step.player, amount: time }] : []
  })
}

const atLeast = (minimum: number, feats: Feat[]) => feats.filter(({ amount }) => amount >= minimum)

function award(kind: AwardKind, feats: Feat[], best = Math.max): Award[] {
  if (feats.length === 0) return []
  const amount = best(...feats.map(feat => feat.amount))
  const winners = feats.filter(feat => feat.amount === amount)
  const categories = new Set(winners.map(({ category }) => category))
  const [shared = null] = categories.size === 1 ? categories : []
  return [{ kind, players: [...new Set(winners.map(({ player }) => player))], amount, category: shared }]
}

export function awardsOf(game: Game, titles: string[][]): Award[] {
  const states = statesOf(game)
  const answers = answersIn(states, titles)
  const feats = (featOf: (own: Answer[], player: number) => Omit<Feat, 'player'>): Feat[] =>
    game.players.map((_, player) => ({ player, ...featOf(answers.filter(answer => answer.player === player), player) }))
  const right = (own: Answer[]) => own.filter(({ isRight }) => isRight)
  return [
    ...award('most-correct', atLeast(1, feats(own => ({ amount: right(own).length })))),
    ...award('longest-streak', atLeast(MIN_STREAK, feats(own => ({ amount: longestStreak(own) })))),
    ...award('biggest-comeback', atLeast(1, feats((_, player) => ({ amount: comeback(states, player) })))),
    ...award('biggest-bet', atLeast(1, feats(own => ({ amount: Math.max(0, ...right(own).map(({ bet }) => bet ?? 0)) })))),
    ...award('best-category', atLeast(MIN_IN_CATEGORY, feats(bestCategory))),
    ...award('fastest-buzz', correctBuzzTimes(game, states), Math.min),
  ]
}
