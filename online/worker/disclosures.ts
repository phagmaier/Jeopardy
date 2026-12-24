import { FINAL_CLUE_PLACE, boardPlace, cluePlace } from '../../src/bank/cluePlace.ts'
import type { BankGame, Clue } from '../../src/bank/format.ts'

export type Secret = { place: string; kind: 'title' | 'clue' | 'answer' | 'source' | 'credit'; texts: string[] }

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

type Contents = { texts: string[]; positions: string[] }

function contentsOf(value: unknown): Contents {
  if (typeof value === 'string') return { texts: [value], positions: [] }
  if (typeof value !== 'object' || value === null) return { texts: [], positions: [] }
  const { category, row } = value as Record<string, unknown>
  const inside = Object.values(value).map(contentsOf)
  return {
    texts: inside.flatMap(({ texts }) => texts),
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
        const { texts, positions } = contentsOf(JSON.parse(message))
        texts.forEach(text => received.add(text))
        const unexplained = [...new Set(texts)].filter(text => !allowedTexts.has(text))
        return [
          ...positions.filter(position => !openedPositions.has(position)).map(() => 'an unopened position'),
          ...patterns
            .filter(({ secret, words }) => !allowed.has(secret) && words.some(word => unexplained.some(text => word.test(text))))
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
