import type { PlayerView } from '../room/room.ts'

export function connectionLabel({ devices, connected }: PlayerView): string {
  if (devices === 0) return 'No device'
  if (connected === 0) return 'Disconnected'
  return connected === 1 ? 'Connected' : `${connected} devices`
}
