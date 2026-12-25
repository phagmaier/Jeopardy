import { useCallback, useEffect, useRef, useState } from 'react'
import type { Cue } from '../board/cues.ts'
import { playEffect } from './playEffect.ts'
import { type SoundChoice, loadSoundChoice, saveSoundChoice } from './soundChoice.ts'

const SAMPLE: Cue = 'buzz'

export const SOUND_CONTROL_CLASS = 'sound-control'

const isOnSoundControl = ({ target }: Event) => target instanceof Element && target.closest(`.${SOUND_CONTROL_CLASS}`) !== null

export function useSound() {
  const [{ isOn, volume }, setChoice] = useState(loadSoundChoice)
  const [isRunning, setRunning] = useState(false)
  const context = useRef<AudioContext>(null)
  const isSampleDue = useRef(false)
  const latestVolume = useRef(volume)
  const status = !isOn ? 'off' : isRunning ? 'on' : 'blocked'

  const choose = (choice: SoundChoice) => {
    latestVolume.current = choice.volume
    setChoice(choice)
    saveSoundChoice(choice)
  }
  const play = useCallback((cue: Cue) => {
    if (context.current?.state === 'running') playEffect(context.current, cue, latestVolume.current)
  }, [])
  const resume = () => void context.current?.resume()

  useEffect(() => {
    if (!isOn) return
    const opened = new AudioContext()
    const follow = () => {
      setRunning(opened.state === 'running')
      if (opened.state !== 'running' || !isSampleDue.current) return
      isSampleDue.current = false
      play(SAMPLE)
    }
    context.current = opened
    opened.addEventListener('statechange', follow)
    return () => {
      opened.removeEventListener('statechange', follow)
      context.current = null
      setRunning(false)
      void opened.close()
    }
  }, [isOn, play])

  useEffect(() => {
    if (status !== 'blocked') return
    const resumeElsewhere = (event: Event) => {
      if (!isOnSoundControl(event)) resume()
    }
    addEventListener('click', resumeElsewhere)
    addEventListener('keydown', resumeElsewhere)
    return () => {
      removeEventListener('click', resumeElsewhere)
      removeEventListener('keydown', resumeElsewhere)
    }
  }, [status])

  return {
    status,
    volume,
    play,
    turnOn: () => {
      isSampleDue.current = true
      choose({ isOn: true, volume })
      resume()
    },
    mute: () => choose({ isOn: false, volume }),
    setVolume: (chosen: number) => {
      choose({ isOn, volume: chosen })
      play(SAMPLE)
    },
  } as const
}

export type Sound = ReturnType<typeof useSound>
