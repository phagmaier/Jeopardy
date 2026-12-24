import { isDeviceKey, newDeviceKey } from './room/messages.ts'

const STORAGE_KEY = 'trivia-night-online:device'
const keyForThisPage = newDeviceKey()

export function savedDeviceKey(): string | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isDeviceKey(saved)) return saved
    localStorage.setItem(STORAGE_KEY, keyForThisPage)
    return keyForThisPage
  } catch {
    return null
  }
}

export const deviceKey = () => savedDeviceKey() ?? keyForThisPage
