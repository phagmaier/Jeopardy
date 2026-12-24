import { useLayoutEffect, useRef } from 'react'

const SMALLEST_PERCENT = 30
const STEP_PERCENT = 2

export function FittedText({ text, wraps = false }: { text: string; wraps?: boolean }) {
  const frame = useRef<HTMLSpanElement>(null)
  const content = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const fit = () => {
      const outer = frame.current
      const inner = content.current
      if (!outer || !inner) return
      const isTooLarge = () => inner.scrollWidth > inner.clientWidth || inner.offsetHeight > outer.clientHeight
      let percent = 100
      inner.style.fontSize = ''
      while (isTooLarge() && percent > SMALLEST_PERCENT) {
        percent -= STEP_PERCENT
        inner.style.fontSize = `${percent}%`
      }
    }
    fit()
    void document.fonts.ready.then(fit)
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [text, wraps])

  return (
    <span ref={frame} className={wraps ? 'board-fitted wraps' : 'board-fitted'}>
      <span ref={content}>{text}</span>
    </span>
  )
}
