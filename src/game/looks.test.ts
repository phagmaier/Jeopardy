import { expect, test } from 'vitest'
import { AVATARS, LOOK_COLORS, type Look, freeChoices, freeLook, usualLooks } from './looks.ts'

test('names that haven’t chosen get six different looks, in the order they were added', () => {
  const looks = Array.from({ length: 6 }).reduce<Look[]>(others => [...others, freeLook(others)], [])
  expect(looks).toEqual(usualLooks(6))
  expect(new Set(looks.map(({ avatar }) => avatar)).size).toBe(6)
  expect(new Set(looks.map(({ color }) => color)).size).toBe(6)
})

test('a new name never gets an avatar or color that somebody already has', () => {
  const others: Look[] = [{ avatar: 'charmer', color: 'violet' }, { avatar: 'smiley', color: 'pink' }]
  expect(freeLook(others)).toEqual({ avatar: 'winker', color: 'mint' })
})

test('the looks of the other names aren’t offered, and six names always leave a choice', () => {
  const { avatars, colors } = freeChoices(usualLooks(5))
  expect(avatars).toEqual(AVATARS.slice(5))
  expect(colors).toEqual(LOOK_COLORS.slice(5))
})
