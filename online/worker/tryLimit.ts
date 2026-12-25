export const MOST_TRIES = 10
export const TRY_WINDOW_MS = 60_000

export type TryWindow = { tries: number; endsAt: number }

export function countTry(current: TryWindow | undefined, now: number): TryWindow | null {
  if (!current || now >= current.endsAt) return { tries: 1, endsAt: now + TRY_WINDOW_MS }
  return current.tries < MOST_TRIES ? { ...current, tries: current.tries + 1 } : null
}
