const LEADING_ARTICLES = ['the', 'a', 'an']
const ALWAYS_COMMON_LENGTH = 2
const OFTEN_COMMON_LENGTH = 3

const wordsOf = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/&/g, ' and ')
    .replace(/['’]s(?![\p{L}\p{N}])/giu, '')
    .replace(/['’.]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(word => word !== '')

const withoutArticle = (words: string[]) =>
  words.length > 1 && LEADING_ARTICLES.includes(words[0]?.toLowerCase() ?? '') ? words.slice(1) : words

const lowerCase = (words: string[]) => words.map(word => word.toLowerCase())

export const comparable = (text: string) => lowerCase(withoutArticle(wordsOf(text))).join(' ')

export function otherNames(answer: string, accept: string[]) {
  const answerWords = new Set(lowerCase(wordsOf(answer)))
  return accept.filter(wording => lowerCase(withoutArticle(wordsOf(wording))).some(word => !answerWords.has(word)))
}

const includesPhrase = (words: string[], phrase: string[]) =>
  phrase.length > 0 && words.some((_, start) => phrase.every((word, offset) => words[start + offset] === word))

const includesAnyCase = (text: string, phrase: string[]) =>
  includesPhrase(lowerCase(wordsOf(text)), lowerCase(phrase))

export function givesAwayOwnAnswer(text: string, wording: string) {
  const phrase = withoutArticle(wordsOf(wording))
  return phrase.join('').length <= OFTEN_COMMON_LENGTH
    ? includesPhrase(wordsOf(text), phrase)
    : includesAnyCase(text, phrase)
}

export function givesAwayAnotherAnswer(text: string, wording: string) {
  const phrase = withoutArticle(wordsOf(wording))
  if (phrase.join('').length <= ALWAYS_COMMON_LENGTH) return false
  return phrase.length === 1 ? includesPhrase(wordsOf(text), phrase) : includesAnyCase(text, phrase)
}
