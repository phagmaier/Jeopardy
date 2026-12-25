import { CATEGORY_COUNT, ROW_COUNT } from '../game/game.ts'
import { FINAL_CLUE_PLACE, boardPlace, categoryPlace, cluePlace } from './cluePlace.ts'
import {
  type Clue,
  MAX_ANSWER_LENGTH,
  MAX_CLUE_LENGTH,
  MAX_PICTURE_CLUE_LENGTH,
  MAX_TITLE_LENGTH,
  ORIGINAL_TOPICS,
  type Picture,
  ROTATING_MIX,
  ROTATING_TOPICS,
  type Topic,
} from './format.ts'
import { comparable, givesAwayAnotherAnswer, givesAwayOwnAnswer, otherNames } from './wording.ts'

export type PictureFile = { name: string; bytes: number; isImage: boolean }
export type BankFolder = { folder: string; game: unknown; pictures: PictureFile[] }
export type Problem = { file: string; place?: string; message: string }

const BOARD_COUNT = 2
const LAST_ORIGINAL_GAME = 10
const ORIGINAL_PICTURES = { least: 3, most: 5 }
const ROTATING_PICTURES = { least: 8, most: 10 }
const MOST_SPORTS_AND_HISTORY = 3
const MOST_SPORTS_AND_HISTORY_ON_A_BOARD = 2
const MAX_PICTURE_BYTES = 1_000_000
const PICTURE_NAME = /^(board-[12]-category-[1-6]|final-clue)\.(jpg|jpeg|png|webp)$/
const FREE_LICENSE = /^(public domain|cc0( 1\.0)?|cc by(-sa)? \d\.\d( [a-z]{2,4})?)$/i

const SPORTS: Topic[] = ['NBA', 'college basketball', 'college football', 'NFL']
const PLACES: Topic[] = ['geography', 'chain restaurants']
const HISTORY: Topic[] = ['history', 'famous people from history', 'US presidents']
const ENTERTAINMENT: Topic[] = ['music', 'movies', 'celebrities']
const SPORTS_AND_HISTORY: Topic[] = [...SPORTS, 'Olympics', ...HISTORY]

type Fields = Record<string, unknown>
type Report = (message: string) => void
type PlacedTitle = { file: string; place: string; title: string; ownClues: PlacedClue[] }
type PlacedClue = { file: string; place: string; clue: Clue }
type CheckedGame = { titles: PlacedTitle[]; clues: PlacedClue[] }

const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFilled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

const isWebLink = (value: unknown) => {
  if (typeof value !== 'string' || !URL.canParse(value)) return false
  return new URL(value).protocol === 'https:'
}

const isRealDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

const lengthOf = (text: string) => [...text].length

const isOneOf = (topics: readonly Topic[], value: unknown): value is Topic => topics.some(topic => topic === value)

const countIn = (topics: Topic[], group: Topic[]) => topics.filter(topic => group.includes(topic)).length

function checkOriginalBoard(topics: Topic[], report: Report) {
  if (countIn(topics, SPORTS) !== 2) report('there have to be two of the four sports')
  if (countIn(topics, PLACES) !== 1) report('there has to be one of geography or chain restaurants')
  if (countIn(topics, HISTORY) > 2) report('there are more than two history topics')
  if (countIn(topics, ENTERTAINMENT) > 2) report('there are more than two entertainment topics')
}

function checkOriginalTopics(topics: Topic[], report: Report) {
  ORIGINAL_TOPICS.forEach(topic => {
    const uses = countIn(topics, [topic])
    if (uses !== 1) report(`the topic ${topic} is used ${uses} times instead of once`)
  })
}

function checkRotatingBoard(topics: Topic[], report: Report) {
  if (countIn(topics, SPORTS_AND_HISTORY) > MOST_SPORTS_AND_HISTORY_ON_A_BOARD) {
    report('there are more than two sports and history categories')
  }
}

function checkRotatingTopics(topics: Topic[], report: Report) {
  ROTATING_TOPICS.forEach(topic => {
    const uses = countIn(topics, [topic])
    if (uses > 1) report(`the topic ${topic} is used ${uses} times`)
  })
  const sportsAndHistory = countIn(topics, SPORTS_AND_HISTORY)
  if (sportsAndHistory > MOST_SPORTS_AND_HISTORY) {
    report(`there are ${sportsAndHistory} sports and history categories, and a rotating game has up to ${MOST_SPORTS_AND_HISTORY}`)
  }
}

const ORIGINAL_RULES = {
  topics: ORIGINAL_TOPICS,
  unknownTopic: 'the topic isn’t one of the original 12',
  pictures: ORIGINAL_PICTURES,
  checkBoardTopics: checkOriginalBoard,
}

const ROTATING_RULES = {
  topics: ROTATING_TOPICS,
  unknownTopic: 'the topic isn’t in the pool',
  pictures: ROTATING_PICTURES,
  checkBoardTopics: checkRotatingBoard,
}

function checkText(value: unknown, name: string, limit: number, report: Report): value is string {
  if (!isFilled(value)) {
    report(`the ${name} is missing`)
    return false
  }
  if (lengthOf(value) > limit) report(`the ${name} is ${lengthOf(value)} characters, over the limit of ${limit}`)
  if (comparable(value) === '') report(`the ${name} has no letters or digits`)
  return true
}

function checkPicture(value: unknown, report: Report): Picture | null {
  if (!isFields(value)) {
    report('the picture isn’t an object')
    return null
  }
  const missing: string[] = []
  const read = (field: keyof Picture) => {
    const text = value[field]
    if (isFilled(text)) return text
    missing.push(field)
    return ''
  }
  const picture: Picture = {
    file: read('file'),
    description: read('description'),
    author: read('author'),
    license: read('license'),
    source: read('source'),
  }
  if (missing.length > 0) report(`the picture has no ${missing.join(', ')}`)
  if (picture.file && !PICTURE_NAME.test(picture.file)) {
    report('the picture’s file has to be named after its place, such as board-1-category-3.jpg')
  }
  if (picture.license && !FREE_LICENSE.test(picture.license)) {
    report('the picture’s license has to be Public domain, CC0, CC BY or CC BY-SA, with the version for the last two')
  }
  if (value.changes !== undefined && !isFilled(value.changes)) report('the picture’s changes are blank')
  if (picture.source && !isWebLink(picture.source)) report('the picture’s source isn’t an https link')
  return picture
}

function checkClue(value: unknown, today: string, report: Report): Clue | null {
  if (!isFields(value)) {
    report('the clue is missing')
    return null
  }
  const { text, answer, accept, source, checked, picture } = value
  const hasPicture = picture !== undefined
  const readPicture = hasPicture ? checkPicture(picture, report) : null
  const isTextUsable = checkText(text, 'clue text', hasPicture ? MAX_PICTURE_CLUE_LENGTH : MAX_CLUE_LENGTH, report)
  const isAnswerUsable = checkText(answer, 'answer', MAX_ANSWER_LENGTH, report)
  const isAcceptUsable = Array.isArray(accept) && accept.every(isFilled)
  if (!isAcceptUsable) report('the accepted wordings aren’t a list of texts')
  if (!isWebLink(source)) report('the source isn’t an https link')
  if (!isRealDate(checked)) report('the checked date isn’t a real date written as YYYY-MM-DD')
  else if (checked > today) report('the checked date is in the future')
  if (!isTextUsable || !isAnswerUsable) return null
  return {
    text,
    answer,
    accept: isAcceptUsable ? accept : [],
    source: String(source),
    checked: String(checked),
    ...(readPicture && { picture: readPicture }),
  }
}

function checkGame({ folder, game, pictures }: BankFolder, today: string, problems: Problem[]): CheckedGame {
  const file = `bank/${folder}/game.json`
  const reportAt = (place?: string) => (message: string) => {
    problems.push(place === undefined ? { file, message } : { file, place, message })
  }
  const report = reportAt()
  const titles: PlacedTitle[] = []
  const clues: PlacedClue[] = []

  if (!isFields(game)) {
    report('the file is missing or isn’t valid JSON')
    return { titles, clues }
  }

  const { number, mix, boards, final } = game
  const isOriginal = Number(number) <= LAST_ORIGINAL_GAME
  const isRotating = mix !== undefined && !isOriginal
  const { topics: allowedTopics, unknownTopic, pictures: pictureLimits, checkBoardTopics } = isRotating ? ROTATING_RULES : ORIGINAL_RULES
  if (mix !== undefined && mix !== ROTATING_MIX) report(`the mix can only be “${ROTATING_MIX}”`)
  if (mix !== undefined && isOriginal) report(`games 1 to ${LAST_ORIGINAL_GAME} can’t have a rotating mix`)
  if (!Number.isInteger(number) || Number(number) < 1) report('the game number isn’t a positive whole number')
  else if (folder !== `game-${String(number).padStart(2, '0')}`) report('the game number doesn’t match the folder name')

  const checkTitle = (title: unknown, place: string, ownClues: PlacedClue[]) => {
    if (checkText(title, 'title', MAX_TITLE_LENGTH, reportAt(place))) titles.push({ file, place, title, ownClues })
  }

  const checkPlacedClue = (value: unknown, place: string): PlacedClue[] => {
    const clue = checkClue(value, today, reportAt(place))
    if (!clue) return []
    const placed = { file, place, clue }
    clues.push(placed)
    return [placed]
  }

  const checkCategory = (category: unknown, board: number, position: number): Topic[] => {
    const place = categoryPlace(board, position)
    if (!isFields(category)) {
      reportAt(place)('the category is missing')
      return []
    }
    const list = Array.isArray(category.clues) ? category.clues : []
    if (list.length !== ROW_COUNT) {
      reportAt(place)(`there are ${list.length} clues instead of ${ROW_COUNT}`)
    }
    const ownClues = list
      .slice(0, ROW_COUNT)
      .flatMap((clue, row) => checkPlacedClue(clue, cluePlace(board, position, row)))
    checkTitle(category.title, place, ownClues)
    if (ownClues.filter(({ clue }) => clue.picture).length > 1) reportAt(place)('there is more than one picture clue')
    if (isOneOf(allowedTopics, category.topic)) return [category.topic]
    reportAt(place)(unknownTopic)
    return []
  }

  const checkBoard = (categories: unknown, board: number): Topic[] => {
    const reportBoard = reportAt(boardPlace(board))
    if (!Array.isArray(categories) || categories.length !== CATEGORY_COUNT) {
      reportBoard(`there aren’t ${CATEGORY_COUNT} categories`)
    }
    const list: unknown[] = Array.isArray(categories) ? categories : []
    const topics = list.flatMap((category, position) => checkCategory(category, board, position))
    if (topics.length === CATEGORY_COUNT) checkBoardTopics(topics, reportBoard)
    return topics
  }

  if (!Array.isArray(boards) || boards.length !== BOARD_COUNT) report(`there aren’t ${BOARD_COUNT} boards`)
  const topics = (Array.isArray(boards) ? boards : []).slice(0, BOARD_COUNT).flatMap(checkBoard)
  const finalTopic = isFields(final) && isOneOf(allowedTopics, final.topic) ? [final.topic] : []
  if (isRotating) checkRotatingTopics([...topics, ...finalTopic], report)
  else checkOriginalTopics(topics, report)

  if (isFields(final)) {
    if (finalTopic.length === 0) reportAt(FINAL_CLUE_PLACE)(unknownTopic)
    checkTitle(final.title, FINAL_CLUE_PLACE, checkPlacedClue(final.clue, FINAL_CLUE_PLACE))
  } else {
    reportAt(FINAL_CLUE_PLACE)('the final clue is missing')
  }

  checkPictureFiles(clues, pictures, pictureLimits, folder, reportAt, problems)
  return { titles, clues }
}

function checkPictureFiles(
  clues: PlacedClue[],
  pictures: PictureFile[],
  { least, most }: { least: number; most: number },
  folder: string,
  reportAt: (place?: string) => Report,
  problems: Problem[],
) {
  const listed = clues.flatMap(({ place, clue }) => (clue.picture ? [{ place, name: clue.picture.file }] : []))
  if (listed.length < least || listed.length > most) {
    reportAt()(`there are ${listed.length} picture clues, and a game has ${least} to ${most}`)
  }
  listed.forEach(({ place, name }, index) => {
    if (!pictures.some(picture => picture.name === name)) reportAt(place)('the picture file doesn’t exist')
    if (listed.findIndex(other => other.name === name) < index) reportAt(place)('the picture is already used')
  })
  pictures.forEach(({ name, bytes, isImage }) => {
    const file = `bank/${folder}/${name}`
    if (!listed.some(picture => picture.name === name)) problems.push({ file, message: 'no clue uses this file' })
    if (bytes === 0) problems.push({ file, message: 'the picture is empty' })
    else if (!isImage) problems.push({ file, message: 'the file isn’t the kind of picture its name says' })
    if (bytes > MAX_PICTURE_BYTES) problems.push({ file, message: 'the picture is over 1 MB' })
  })
}

const isGivenAwayBy = (text: string) => ({ clue }: PlacedClue) =>
  [clue.answer, ...clue.accept].some(wording => givesAwayOwnAnswer(text, wording))

const isGivenAwayElsewhereBy = (text: string) => ({ clue }: PlacedClue) =>
  [clue.answer, ...otherNames(clue.answer, clue.accept)].some(wording => givesAwayAnotherAnswer(text, wording))

function checkGiveaways({ titles, clues }: CheckedGame, problems: Problem[]) {
  clues.forEach(own => {
    const { file, place, clue } = own
    const isGivenAway = (text: string) => isGivenAwayBy(text)(own)
    if (isGivenAway(clue.text)) problems.push({ file, place, message: 'the clue text contains its own answer' })
    if (clue.picture && isGivenAway(clue.picture.description)) {
      problems.push({ file, place, message: 'the picture’s description contains the answer' })
    }
    clues
      .filter(other => other !== own)
      .filter(isGivenAwayElsewhereBy(clue.text))
      .forEach(other => {
        problems.push({ file, place, message: `the clue text gives away the answer at ${other.place}` })
      })
  })
  titles.forEach(({ file, place, title, ownClues }) => {
    const givenAway = clues.filter(clue =>
      ownClues.includes(clue) ? isGivenAwayBy(title)(clue) : isGivenAwayElsewhereBy(title)(clue),
    )
    givenAway.forEach(clue => {
      problems.push({ file, place, message: `the title gives away the answer at ${clue.place}` })
    })
  })
}

const isSameAnswer = (one: Clue, other: Clue) => {
  const answer = comparable(one.answer)
  const otherAnswer = comparable(other.answer)
  return (
    answer === otherAnswer ||
    otherNames(one.answer, one.accept).some(name => comparable(name) === otherAnswer) ||
    otherNames(other.answer, other.accept).some(name => comparable(name) === answer)
  )
}

const isSameText = (one: Clue, other: Clue) => comparable(one.text) === comparable(other.text)

function checkRepeats(games: CheckedGame[], problems: Problem[]) {
  const titles = games.flatMap(game => game.titles)
  titles.forEach(({ file, place, title }, index) => {
    const earlier = titles.slice(0, index).find(other => comparable(other.title) === comparable(title))
    if (earlier) problems.push({ file, place, message: `the title repeats ${earlier.file}, ${earlier.place}` })
  })
  const clues = games.flatMap(game => game.clues)
  clues.forEach(({ file, place, clue }, index) => {
    const before = clues.slice(0, index)
    const sameAnswer = before.find(other => isSameAnswer(clue, other.clue))
    const sameText = before.find(other => isSameText(clue, other.clue))
    if (sameAnswer) {
      problems.push({ file, place, message: `the answer repeats ${sameAnswer.file}, ${sameAnswer.place}` })
    }
    if (sameText) problems.push({ file, place, message: `the clue text repeats ${sameText.file}, ${sameText.place}` })
  })
}

export function checkBank(folders: BankFolder[], today: string): Problem[] {
  if (folders.length === 0) return [{ file: 'bank', message: 'there are no games' }]
  const problems: Problem[] = []
  const games = folders.map(folder => checkGame(folder, today, problems))
  games.forEach(game => checkGiveaways(game, problems))
  checkRepeats(games, problems)
  return problems
}

const allNames = ({ answer, accept }: Clue) => [answer, ...accept].map(comparable)

export function findDoubts(folders: BankFolder[], today: string): Problem[] {
  const games = folders.map(folder => checkGame(folder, today, []))
  const giveaways = games.flatMap(({ clues }) =>
    clues.flatMap(({ file, place, clue }) =>
      clues
        .filter(other => other.clue !== clue && !isGivenAwayElsewhereBy(clue.text)(other))
        .filter(other => other.clue.accept.some(wording => givesAwayAnotherAnswer(clue.text, wording)))
        .map(other => ({ file, place, message: `the clue text may give away the answer at ${other.place}` })),
    ),
  )
  const clues = games.flatMap(game => game.clues)
  const sharedNames = clues.flatMap(({ file, place, clue }, index) =>
    clues
      .slice(0, index)
      .filter(other => !isSameAnswer(clue, other.clue))
      .filter(other => allNames(clue).some(name => allNames(other.clue).includes(name)))
      .map(other => ({ file, place, message: `an accepted wording also fits ${other.file}, ${other.place}` })),
  )
  return [...giveaways, ...sharedNames]
}

export const describeProblem = ({ file, place, message }: Problem) =>
  `${[file, place].filter(part => part !== undefined).join(', ')}: ${message}`
