import type { Game } from '../game/game.ts'

export type HostMessage = { type: 'game'; game: Game | null } | { type: 'is-board-there' }
export type BoardMessage = { type: 'board-opened' } | { type: 'board-is-here' }

export const openChannel = () => new BroadcastChannel('trivia-night:windows')
