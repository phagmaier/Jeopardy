export const ORIGINAL_TOPICS = [
  'NBA',
  'college basketball',
  'college football',
  'NFL',
  'music',
  'movies',
  'celebrities',
  'geography',
  'history',
  'famous people from history',
  'US presidents',
  'chain restaurants',
] as const

export const ROTATING_TOPICS = [
  ...ORIGINAL_TOPICS,
  'television',
  'cartoons',
  'reality shows',
  'pop culture',
  'food and cooking',
  'brands',
  'animals',
  'sayings',
  'everyday knowledge',
  'wordplay',
  'Olympics',
  'science',
  'travel',
] as const

export const ROTATING_MIX = 'rotating'

export type Topic = (typeof ROTATING_TOPICS)[number]

export type Picture = {
  file: string
  description: string
  author: string
  license: string
  source: string
  changes?: string
}

export type Clue = {
  text: string
  answer: string
  accept: string[]
  source: string
  checked: string
  picture?: Picture
}

export type Category = { topic: Topic; title: string; clues: Clue[] }

export type FinalClue = { topic: Topic; title: string; clue: Clue }

export type BankGame = { number: number; mix?: typeof ROTATING_MIX; boards: [Category[], Category[]]; final: FinalClue }

export const gameFolder = (number: number) => `game-${String(number).padStart(2, '0')}`

export const MAX_CLUE_LENGTH = 110
export const MAX_PICTURE_CLUE_LENGTH = 85
export const MAX_TITLE_LENGTH = 20
export const MAX_ANSWER_LENGTH = 30
