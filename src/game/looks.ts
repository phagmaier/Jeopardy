import type { Game } from './game.ts'

export const AVATARS = ['smiley', 'winker', 'charmer', 'laugher', 'dreamer', 'freckles', 'cat', 'bear', 'rabbit', 'dog', 'lion', 'robot'] as const
export const LOOK_COLORS = ['violet', 'mint', 'pink', 'yellow', 'blue', 'orange', 'lime', 'red', 'white', 'brown'] as const

export type Avatar = (typeof AVATARS)[number]
export type LookColor = (typeof LOOK_COLORS)[number]
export type Look = { avatar: Avatar; color: LookColor }

const usualLook = (place: number): Look => ({
  avatar: AVATARS[place % AVATARS.length]!,
  color: LOOK_COLORS[place % LOOK_COLORS.length]!,
})

export const usualLooks = (count: number): Look[] => Array.from({ length: count }, (_, place) => usualLook(place))

export const freeChoices = (others: Look[]) => ({
  avatars: AVATARS.filter(avatar => !others.some(other => other.avatar === avatar)),
  colors: LOOK_COLORS.filter(color => !others.some(other => other.color === color)),
})

export function freeLook(others: Look[]): Look {
  const { avatars, colors } = freeChoices(others)
  const { avatar, color } = usualLook(others.length)
  return {
    avatar: avatars.includes(avatar) ? avatar : avatars[0]!,
    color: colors.includes(color) ? color : colors[0]!,
  }
}

export const isTaken = ({ avatar, color }: Partial<Look>, others: Look[]) =>
  others.some(other => other.avatar === avatar || other.color === color)

export const isLook = (look: Partial<Look> | null | undefined): look is Look =>
  AVATARS.some(avatar => avatar === look?.avatar) && LOOK_COLORS.some(color => color === look?.color)

const areUsable = (looks: Look[], count: number) =>
  Array.isArray(looks) && looks.length === count &&
  looks.every((look, place) => isLook(look) && !isTaken(look, looks.slice(0, place)))

export const looksOf = ({ players, looks }: Pick<Game, 'players' | 'looks'>) => looks ?? usualLooks(players.length)

export function withUsableLooks(game: Game): Game {
  const { looks, ...rest } = game
  return looks === undefined || areUsable(looks, game.players.length) ? game : rest
}
