import type { AnimationEvent } from 'react'

export const whenAnimationEnds = (settle: () => void) => (event: AnimationEvent) => {
  if (event.target === event.currentTarget && event.pseudoElement === '') settle()
}
