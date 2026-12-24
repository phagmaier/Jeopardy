import { FINAL_CLUE_PLACE, boardPlace, cluePlace } from '../../src/bank/cluePlace.ts'
import type { BankGame, Clue } from '../../src/bank/format.ts'

type SecretKind = 'title' | 'clue' | 'answer' | 'source' | 'credit' | 'bet' | 'written answer'
export type Secret = { place: string; kind: SecretKind; texts: string[] }

const clueSecrets = (place: string, { text, answer, accept, source, picture }: Clue): Secret[] => [
  { place, kind: 'clue', texts: [text, ...(picture ? [picture.file, picture.description] : [])] },
  { place, kind: 'answer', texts: [answer, ...accept] },
  { place, kind: 'source', texts: [source] },
  { place, kind: 'credit', texts: picture ? [picture.source, picture.author] : [] },
]

export const secretsOf = ({ boards, final }: BankGame): Secret[] => [
  ...boards.flatMap((categories, board) => [
    { place: boardPlace(board), kind: 'title' as const, texts: categories.map(({ title }) => title) },
    ...categories.flatMap(({ clues }, category) =>
      clues.flatMap((clue, row) => clueSecrets(cluePlace(board, category, row), clue)),
    ),
  ]),
  { place: FINAL_CLUE_PLACE, kind: 'title', texts: [final.title] },
  ...clueSecrets(FINAL_CLUE_PLACE, final.clue),
]

export type SampleEntry = { player: number; place: string; bet: number; draft: string; answer: string }

export const entrySecrets = ({ place, bet, draft, answer }: SampleEntry): Secret[] => [
  { place, kind: 'bet', texts: [String(bet), bet.toLocaleString('en-US')] },
  { place, kind: 'written answer', texts: [answer, draft] },
]

type Contents = { texts: string[]; numbers: string[]; positions: string[] }

function contentsOf(value: unknown): Contents {
  if (typeof value === 'string') return { texts: [value], numbers: [], positions: [] }
  if (typeof value === 'number') return { texts: [], numbers: [String(value)], positions: [] }
  if (typeof value !== 'object' || value === null) return { texts: [], numbers: [], positions: [] }
  const { category, row } = value as Record<string, unknown>
  const inside = Object.values(value).map(contentsOf)
  return {
    texts: inside.flatMap(({ texts }) => texts),
    numbers: inside.flatMap(({ numbers }) => numbers),
    positions: [
      ...(typeof category === 'number' ? [`${category}-${row}`] : []),
      ...inside.flatMap(({ positions }) => positions),
    ],
  }
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const asWords = (text: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escaped(text)}(?![\\p{L}\\p{N}])`, 'iu')

export function createScreenRecord(secrets: Secret[]) {
  const patterns = secrets.map(secret => ({ secret, words: secret.texts.map(asWords) }))
  const allowed = new Set<Secret>()
  const allowedTexts = new Set<string>()
  const openedPositions = new Set<string>()
  const received = new Set<string>()
  let unchecked: string[] = []

  return {
    record: (message: string) => {
      unchecked.push(message)
    },
    allow(place: string, ...kinds: Secret['kind'][]) {
      for (const secret of secrets) {
        if (secret.place !== place || !kinds.includes(secret.kind)) continue
        allowed.add(secret)
        secret.texts.forEach(text => allowedTexts.add(text))
      }
    },
    allowPosition: (category: number, row: number) => {
      openedPositions.add(`${category}-${row}`)
    },
    startNextBoard: () => openedPositions.clear(),
    takeEarly(): string[] {
      const early = unchecked.flatMap(message => {
        const { texts, numbers, positions } = contentsOf(JSON.parse(message))
        texts.forEach(text => received.add(text))
        const unexplained = [...new Set(texts)].filter(text => !allowedTexts.has(text))
        const isDisclosed = ({ secret, words }: (typeof patterns)[number]) => {
          const candidates = secret.kind === 'bet' ? [...unexplained, ...numbers] : unexplained
          return words.some(word => candidates.some(text => word.test(text)))
        }
        return [
          ...positions.filter(position => !openedPositions.has(position)).map(() => 'an unopened position'),
          ...patterns
            .filter(pattern => !allowed.has(pattern.secret) && isDisclosed(pattern))
            .map(({ secret }) => `${secret.place}: ${secret.kind}`),
        ]
      })
      unchecked = []
      return [...new Set(early)]
    },
    placesReceived: (kind: Secret['kind']) =>
      secrets.filter(secret => secret.kind === kind && secret.texts[0] && received.has(secret.texts[0])).map(({ place }) => place),
  }
}

export type ScreenRecord = ReturnType<typeof createScreenRecord>
