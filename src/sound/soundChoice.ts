const STORAGE_KEY = 'trivia-night:sound'

export const LOUDEST = 5
export type SoundChoice = { isOn: boolean; volume: number }

const SILENT: SoundChoice = { isOn: false, volume: 3 }

const isVolume = (volume: unknown): volume is number =>
  Number.isInteger(volume) && Number(volume) >= 1 && Number(volume) <= LOUDEST

export function loadSoundChoice(): SoundChoice {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (typeof saved !== 'object' || saved === null) return SILENT
    const { isOn, volume } = saved as Record<string, unknown>
    return { isOn: isOn === true, volume: isVolume(volume) ? volume : SILENT.volume }
  } catch {
    return SILENT
  }
}

export function saveSoundChoice(choice: SoundChoice) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choice))
  } catch {
    return
  }
}
