import { type GameState, maximumFinalBet } from '../../src/game/game.ts'

export type FinalEntry = { bet: number | null; answer: string; isAnswerDone: boolean; answerEdit: number | null }
export type FinalEntries = Record<number, FinalEntry>
export type WrittenAnswer = { text: string; isDone: boolean; edit: number }

export const MAX_ANSWER_LENGTH = 60
const IN_FLIGHT_MS = 1000

export function entryOf(entries: FinalEntries, state: GameState, player: number): FinalEntry {
  const entry = entries[player] ?? { bet: null, answer: '', isAnswerDone: false, answerEdit: null }
  const isTooHigh = entry.bet !== null && entry.bet > maximumFinalBet(state, player)
  return isTooHigh ? { ...entry, bet: null } : entry
}

export function placeBet(entries: FinalEntries, state: GameState, player: number, bet: number): FinalEntries {
  const { final } = state
  if (final?.phase !== 'category' || !final.order.includes(player)) return entries
  if (!Number.isSafeInteger(bet) || bet < 0 || bet > maximumFinalBet(state, player)) return entries
  return { ...entries, [player]: { ...entryOf(entries, state, player), bet } }
}

export function writeAnswer(
  entries: FinalEntries,
  state: GameState,
  player: number,
  { text, isDone, edit }: WrittenAnswer,
  now: number,
): FinalEntries {
  const { final } = state
  if (final?.phase !== 'writing' || !final.order.includes(player)) return entries
  if (now > final.endsAt + IN_FLIGHT_MS || text.length > MAX_ANSWER_LENGTH) return entries
  return { ...entries, [player]: { ...entryOf(entries, state, player), answer: text, isAnswerDone: isDone, answerEdit: edit } }
}

export function betToShow(entries: FinalEntries, state: GameState): number | null {
  const { final } = state
  return final?.phase === 'marking' && final.bet === null ? entryOf(entries, state, final.order[0]!).bet : null
}
