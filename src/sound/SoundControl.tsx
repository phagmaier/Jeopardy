import { LOUDEST } from './soundChoice.ts'
import { SOUND_CONTROL_CLASS, type Sound } from './useSound.ts'

const LABELS: Record<Sound['status'], string> = {
  off: 'Turn sound on',
  blocked: 'No sound yet. Click here to start it',
  on: 'Mute',
}
const WAVES = 'M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12'
const CROSS = 'M16 9l6 6M22 9l-6 6'

export function SoundControl({ sound: { status, volume, turnOn, mute, setVolume } }: { sound: Sound }) {
  const isOn = status === 'on'
  return (
    <div className={`${SOUND_CONTROL_CLASS} ${status}`}>
      <button type="button" onClick={isOn ? mute : turnOn}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9.5v5h4l5 4v-13l-5 4z" fill="currentColor" />
          <path d={isOn ? WAVES : CROSS} />
        </svg>
        {LABELS[status]}
      </button>
      {isOn && (
        <input
          type="range"
          aria-label="Volume"
          min={1}
          max={LOUDEST}
          value={volume}
          onChange={event => setVolume(event.currentTarget.valueAsNumber)}
        />
      )}
    </div>
  )
}
