import type { Cue } from '../board/cues.ts'
import { LOUDEST } from './soundChoice.ts'

type Note = { wave: OscillatorType; pitch: number; endPitch?: number; at: number; seconds: number; loudness: number }

const QUEUE_SECONDS = 0.02
const FADE_IN_SECONDS = 0.012
const HOLD_SHARE = 0.4
const NEARLY_SILENT = 0.0001
const LOUDEST_GAIN = 0.6

const EFFECTS: Record<Cue, Note[]> = {
  buzz: [
    { wave: 'triangle', pitch: 880, at: 0, seconds: 0.09, loudness: 0.8 },
    { wave: 'triangle', pitch: 880, at: 0.12, seconds: 0.13, loudness: 0.8 },
  ],
  right: [
    { wave: 'sine', pitch: 523, at: 0, seconds: 0.16, loudness: 0.7 },
    { wave: 'sine', pitch: 659, at: 0.11, seconds: 0.16, loudness: 0.7 },
    { wave: 'sine', pitch: 988, at: 0.22, seconds: 0.42, loudness: 0.7 },
  ],
  wrong: [
    { wave: 'triangle', pitch: 311, endPitch: 277, at: 0, seconds: 0.2, loudness: 0.9 },
    { wave: 'triangle', pitch: 233, endPitch: 165, at: 0.2, seconds: 0.42, loudness: 0.9 },
  ],
  victory: [
    { wave: 'triangle', pitch: 392, at: 0, seconds: 0.18, loudness: 0.5 },
    { wave: 'triangle', pitch: 494, at: 0.14, seconds: 0.18, loudness: 0.5 },
    { wave: 'triangle', pitch: 587, at: 0.28, seconds: 0.18, loudness: 0.5 },
    { wave: 'triangle', pitch: 784, at: 0.42, seconds: 0.3, loudness: 0.5 },
    { wave: 'triangle', pitch: 659, at: 0.7, seconds: 0.18, loudness: 0.5 },
    { wave: 'triangle', pitch: 784, at: 0.88, seconds: 1, loudness: 0.32 },
    { wave: 'sine', pitch: 988, at: 0.88, seconds: 1, loudness: 0.32 },
    { wave: 'sine', pitch: 1175, at: 0.88, seconds: 1, loudness: 0.32 },
  ],
}

export function playEffect(context: BaseAudioContext, cue: Cue, volume: number) {
  const output = context.createGain()
  output.gain.value = LOUDEST_GAIN * (volume / LOUDEST) ** 2
  output.connect(context.destination)
  for (const { wave, pitch, endPitch = pitch, at, seconds, loudness } of EFFECTS[cue]) {
    const start = context.currentTime + QUEUE_SECONDS + at
    const end = start + seconds
    const tone = context.createOscillator()
    tone.type = wave
    tone.frequency.setValueAtTime(pitch, start)
    tone.frequency.exponentialRampToValueAtTime(endPitch, end)
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(loudness, start + FADE_IN_SECONDS)
    envelope.gain.setValueAtTime(loudness, start + seconds * HOLD_SHARE)
    envelope.gain.exponentialRampToValueAtTime(NEARLY_SILENT, end)
    tone.connect(envelope).connect(output)
    tone.start(start)
    tone.stop(end)
  }
}
