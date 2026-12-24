import { savedDeviceKey } from './device.ts'

const UNREACHABLE = 'The game server can’t be reached. Check your connection and try again.'
const NO_STORAGE = 'This browser blocks saved data, which hosting needs. Allow it for this site and try again.'

type Answer = { code: string } | { problem: string }

export async function requestHosting(path: string, password: string, gameNumber?: number): Promise<Answer> {
  const key = savedDeviceKey()
  if (!key) return { problem: NO_STORAGE }
  try {
    const response = await fetch(path, { method: 'POST', body: JSON.stringify({ password, gameNumber, key }) })
    return (await response.json()) as Answer
  } catch {
    return { problem: UNREACHABLE }
  }
}
