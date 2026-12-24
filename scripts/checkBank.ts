import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { type BankFolder, checkBank, describeProblem, findDoubts } from '../src/bank/checkBank.ts'

const GAME_FILE = 'game.json'
const CLUES_PER_GAME = 61
const bankPath = join(import.meta.dirname, '..', 'bank')

const readGame = (path: string): unknown => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return undefined
  }
}

const hasImageContent = (path: string) => {
  const content = readFileSync(path)
  if (/\.jpe?g$/.test(path)) return content.subarray(0, 3).toString('hex') === 'ffd8ff'
  if (path.endsWith('.png')) return content.subarray(1, 4).toString('latin1') === 'PNG'
  return content.subarray(8, 12).toString('latin1') === 'WEBP'
}

const readFolder = (folder: string): BankFolder => {
  const path = join(bankPath, folder)
  const pictures = readdirSync(path)
    .filter(name => name !== GAME_FILE)
    .map(name => ({ name, bytes: statSync(join(path, name)).size, isImage: hasImageContent(join(path, name)) }))
  return { folder, game: readGame(join(path, GAME_FILE)), pictures }
}

const folders = existsSync(bankPath)
  ? readdirSync(bankPath, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
      .sort()
      .map(readFolder)
  : []
const count = (amount: number, noun: string) => `${amount} ${noun}${amount === 1 ? '' : 's'}`
const today = new Date().toLocaleDateString('sv-SE')
const problems = checkBank(folders, today)
const doubts = findDoubts(folders, today)

if (doubts.length > 0) {
  console.log('Check these by eye:')
  doubts.forEach(doubt => console.log(describeProblem(doubt)))
}

if (problems.length > 0) {
  problems.forEach(problem => console.error(describeProblem(problem)))
  console.error(`\n${count(problems.length, 'problem')} found`)
  process.exitCode = 1
} else {
  const pictures = folders.flatMap(folder => folder.pictures).length
  const contents = [count(folders.length, 'game'), count(folders.length * CLUES_PER_GAME, 'clue'), count(pictures, 'picture')]
  console.log(`The bank is valid: ${contents.join(', ')}`)
}
