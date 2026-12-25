import { useLayoutEffect, useRef } from 'react'

const EXPANSION = { duration: 400, easing: 'cubic-bezier(.2, .75, .25, 1)' }

const windowOver = (tile: DOMRect, clue: DOMRect) =>
  [tile.top - clue.top, clue.right - tile.right, clue.bottom - tile.bottom, tile.left - clue.left].map(edge => `${edge}px`).join(' ')

export function useTileExpansion(isExpanding: boolean, onExpanded: () => void) {
  const tile = useRef<HTMLDivElement>(null)
  const clue = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (!isExpanding || !tile.current || !clue.current) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onExpanded()
    const start = windowOver(tile.current.getBoundingClientRect(), clue.current.getBoundingClientRect())
    const { borderRadius: tileRadius } = getComputedStyle(tile.current)
    const { borderRadius } = getComputedStyle(clue.current)
    const expansion = clue.current.animate(
      [{ clipPath: `inset(${start} round ${tileRadius})` }, { clipPath: `inset(0 round ${borderRadius})` }],
      EXPANSION,
    )
    expansion.onfinish = onExpanded
    return () => expansion.cancel()
  }, [isExpanding, onExpanded])

  return { tile, clue }
}
