import { expect, test } from 'vitest'
import { newCode, parseCode } from './code.ts'

test('a new code has five characters and none that look alike', () => {
  for (let draw = 0; draw < 200; draw++) {
    const code = newCode()
    expect(code).toMatch(/^[A-Z0-9]{5}$/)
    expect(code).not.toMatch(/[0O1IL2Z5S8B6G]/)
    expect(parseCode(code)).toBe(code)
  }
})

test.each([
  ['lower case', 'k7rwm', 'K7RWM'],
  ['spaces and dashes', ' K7-R WM ', 'K7RWM'],
  ['too few characters', 'K7RW', null],
  ['too many characters', 'K7RWMX', null],
  ['a character no code has', 'K0RWM', null],
  ['nothing', '', null],
])('reads a code typed with %s', (_, typed, code) => {
  expect(parseCode(typed)).toBe(code)
})
