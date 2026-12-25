import { useEffect, useRef } from 'react'
import { type Cue, type CueHistory, type Moment, firstMoment, followCues } from './cues.ts'

export function useCues(moment: Moment, onCue: ((cue: Cue) => void) | undefined) {
  const history = useRef<CueHistory>(null)
  useEffect(() => {
    history.current = history.current ? followCues(history.current, moment) : firstMoment(moment)
    const { cue } = history.current
    if (cue) onCue?.(cue)
  })
}
