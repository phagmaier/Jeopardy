import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { loadSoundChoice, saveSoundChoice } from './soundChoice.ts'

const SILENT = { isOn: false, volume: 3 }
const saved = new Map<string, string>()

beforeEach(() => {
  saved.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, text: string) => saved.set(key, text),
  })
})
afterEach(() => vi.unstubAllGlobals())

test('sound is off until somebody turns it on, and the choice is then remembered', () => {
  expect(loadSoundChoice()).toEqual(SILENT)
  saveSoundChoice({ isOn: true, volume: 5 })
  expect(loadSoundChoice()).toEqual({ isOn: true, volume: 5 })
  expect([...saved.keys()]).toEqual(['trivia-night:sound'])
})

test.each([
  ['text that isn’t JSON', 'loud', SILENT],
  ['nothing useful', 'null', SILENT],
  ['an unknown kind of choice', '{"isOn":"yes","volume":4}', { isOn: false, volume: 4 }],
  ['a volume above the loudest', '{"isOn":true,"volume":900}', { isOn: true, volume: 3 }],
  ['a volume of zero', '{"isOn":true,"volume":0}', { isOn: true, volume: 3 }],
])('%s in the browser’s storage never makes the game louder than it can be', (_, text, expected) => {
  saved.set('trivia-night:sound', text)
  expect(loadSoundChoice()).toEqual(expected)
})

test('a browser without storage stays silent and keeps working', () => {
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } })
  expect(loadSoundChoice()).toEqual(SILENT)
  expect(() => saveSoundChoice({ isOn: true, volume: 2 })).not.toThrow()
})
