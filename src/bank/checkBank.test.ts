import { describe, expect, test } from 'vitest'
import { type BankFolder, checkBank, describeProblem, findDoubts } from './checkBank.ts'
import { type BankGame, type Category, type Clue, type Picture, type Topic, gameFolder } from './format.ts'

const TODAY = '2026-12-23'

const BOARD_TOPICS: [Topic[], Topic[]] = [
  ['NBA', 'college football', 'chain restaurants', 'music', 'movies', 'history'],
  ['NFL', 'college basketball', 'geography', 'celebrities', 'US presidents', 'famous people from history'],
]

const letters = (number: number) =>
  String(number).replace(/\d/g, digit => 'bcdfghjklm'.charAt(Number(digit)))

const sampleClue = (id: string): Clue => ({
  text: `Sample text ${id}`,
  answer: `Reply ${id}`,
  accept: [],
  source: 'https://example.org/article',
  checked: '2026-12-01',
})

const samplePicture = (file: string): Picture => ({
  file,
  description: 'A grey square',
  author: 'A. Photographer',
  license: 'CC BY-SA 4.0',
  source: 'https://example.org/picture',
})

const sampleCategory = (topic: Topic, id: string): Category => ({
  topic,
  title: `Theme ${id}`,
  clues: Array.from({ length: 5 }, (_, row) => sampleClue(`${id}${letters(row)}`)),
})

function sampleFolder(number = 1) {
  const game: BankGame = {
    number,
    boards: BOARD_TOPICS.map((topics, board) =>
      topics.map((topic, position) => sampleCategory(topic, `x${letters(number * 100 + board * 10 + position)}`)),
    ) as [Category[], Category[]],
    final: { topic: 'geography', title: `Last ${letters(number)}`, clue: sampleClue(`z${letters(number)}`) },
  }
  const files = ['board-1-category-1.jpg', 'board-1-category-2.png', 'board-1-category-3.webp']
  files.forEach((file, position) => {
    clueIn(game, 0, position, 1).picture = samplePicture(file)
  })
  return { folder: gameFolder(number), game, pictures: files.map(name => ({ name, bytes: 1000, isImage: true })) }
}

const categoryIn = (game: BankGame, board: number, position: number) => game.boards[board]![position]!
const clueIn = (game: BankGame, board: number, position: number, row: number) =>
  categoryIn(game, board, position).clues[row]!

const problemsIn = (folders: BankFolder[]) => checkBank(folders, TODAY).map(describeProblem)

type Sample = ReturnType<typeof sampleFolder>

const problemsAfter = (breakIt: (sample: Sample) => void) => {
  const sample = sampleFolder()
  breakIt(sample)
  return problemsIn([sample])
}

test('a valid bank has no problems', () => {
  expect(problemsIn([sampleFolder(1), sampleFolder(2)])).toEqual([])
})

test('an empty bank is a problem', () => {
  expect(problemsIn([])).toEqual(['bank: there are no games'])
})

const GAME = 'bank/game-01/game.json'
const CLUE = `${GAME}, board 2, category 3, $800`

describe('a broken clue is reported at its place', () => {
  const changeClue = (changes: Record<string, unknown>) =>
    problemsAfter(({ game }) => Object.assign(clueIn(game, 1, 2, 1), changes))

  test.each<[string, Record<string, unknown>, string]>([
    ['no text', { text: ' ' }, 'the clue text is missing'],
    ['long text', { text: 'x'.repeat(111) }, 'the clue text is 111 characters, over the limit of 110'],
    ['no answer', { answer: undefined }, 'the answer is missing'],
    ['a long answer', { answer: 'x'.repeat(31) }, 'the answer is 31 characters, over the limit of 30'],
    ['an answer of punctuation', { answer: '?!' }, 'the answer has no letters or digits'],
    ['no accepted wordings', { accept: undefined }, 'the accepted wordings aren’t a list of texts'],
    ['a source without https', { source: 'http://example.org' }, 'the source isn’t an https link'],
    ['no source', { source: '' }, 'the source isn’t an https link'],
    ['an impossible date', { checked: '2026-02-30' }, 'the checked date isn’t a real date written as YYYY-MM-DD'],
    ['a future date', { checked: '2026-12-24' }, 'the checked date is in the future'],
    ['its answer in the text', { text: 'Tokyo is a city', answer: 'Tokyo' }, 'the clue text contains its own answer'],
    [
      'an accepted wording in the text',
      { text: 'JFK was one', answer: 'John Kennedy', accept: ['JFK'] },
      'the clue text contains its own answer',
    ],
  ])('%s', (_, changes, message) => {
    expect(changeClue(changes)).toEqual([`${CLUE}: ${message}`])
  })

  test('missing entirely', () => {
    expect(problemsAfter(({ game }) => Object.assign(categoryIn(game, 1, 2).clues, { 1: null }))).toEqual([
      `${CLUE}: the clue is missing`,
    ])
  })
})

describe('a broken picture is reported at its clue', () => {
  const PICTURE_CLUE = `${GAME}, board 1, category 1, $400`
  const changePicture = (changes: Partial<Picture>) =>
    problemsAfter(({ game }) => Object.assign(clueIn(game, 0, 0, 1).picture!, changes))
  const LICENSE_PROBLEM =
    'the picture’s license has to be Public domain, CC0, CC BY or CC BY-SA, with the version for the last two'

  test.each<[string, Partial<Picture>, string]>([
    ['no author', { author: '' }, 'the picture has no author'],
    ['a non-commercial license', { license: 'CC BY-NC 4.0' }, LICENSE_PROBLEM],
    ['blank changes', { changes: ' ' }, 'the picture’s changes are blank'],
    ['a license without a version', { license: 'CC BY' }, LICENSE_PROBLEM],
    ['a broken source', { source: 'Commons' }, 'the picture’s source isn’t an https link'],
    ['its answer in the description', { description: 'Reply xcbbc' }, 'the picture’s description contains the answer'],
  ])('%s', (_, changes, message) => {
    expect(changePicture(changes)).toEqual([`${PICTURE_CLUE}: ${message}`])
  })

  test('a file name that isn’t its place', () => {
    const renamed = problemsAfter(({ game, pictures }) => {
      clueIn(game, 0, 0, 1).picture!.file = 'reply.jpg'
      pictures[0]!.name = 'reply.jpg'
    })
    expect(renamed).toEqual([
      `${PICTURE_CLUE}: the picture’s file has to be named after its place, such as board-1-category-3.jpg`,
    ])
  })

  test('a missing file', () => {
    expect(problemsAfter(({ pictures }) => void pictures.shift())).toEqual([
      `${PICTURE_CLUE}: the picture file doesn’t exist`,
    ])
  })

  test('text over the limit for a picture clue', () => {
    expect(problemsAfter(({ game }) => Object.assign(clueIn(game, 0, 0, 1), { text: 'x'.repeat(86) }))).toEqual([
      `${PICTURE_CLUE}: the clue text is 86 characters, over the limit of 85`,
    ])
  })
})

describe('a broken game is reported', () => {
  test.each<[string, (sample: Sample) => void, string[]]>([
    ['unreadable file', sample => Object.assign(sample, { game: undefined }), [`${GAME}: the file is missing or isn’t valid JSON`]],
    ['another folder’s number', ({ game }) => void (game.number = 2), [`${GAME}: the game number doesn’t match the folder name`]],
    [
      'a missing clue',
      ({ game }) => void categoryIn(game, 0, 5).clues.pop(),
      [`${GAME}, board 1, category 6: there are 4 clues instead of 5`],
    ],
    [
      'a long title',
      ({ game }) => void (categoryIn(game, 0, 5).title = 'x'.repeat(21)),
      [`${GAME}, board 1, category 6: the title is 21 characters, over the limit of 20`],
    ],
    [
      'a repeated topic',
      ({ game }) => void (categoryIn(game, 0, 0).topic = 'college football'),
      [
        `${GAME}: the topic NBA is used 0 times instead of once`,
        `${GAME}: the topic college football is used 2 times instead of once`,
      ],
    ],
    [
      'topics unevenly split between boards',
      ({ game }) => {
        categoryIn(game, 0, 0).topic = 'US presidents'
        categoryIn(game, 0, 3).topic = 'famous people from history'
        categoryIn(game, 1, 4).topic = 'NBA'
        categoryIn(game, 1, 5).topic = 'music'
      },
      [
        `${GAME}, board 1: there have to be two of the four sports`,
        `${GAME}, board 1: there are more than two history topics`,
        `${GAME}, board 2: there have to be two of the four sports`,
      ],
    ],
    [
      'geography and chain restaurants on one board',
      ({ game }) => {
        categoryIn(game, 0, 3).topic = 'geography'
        categoryIn(game, 1, 2).topic = 'music'
      },
      [
        `${GAME}, board 1: there has to be one of geography or chain restaurants`,
        `${GAME}, board 2: there has to be one of geography or chain restaurants`,
      ],
    ],
    ['no final clue', ({ game }) => void Reflect.deleteProperty(game, 'final'), [`${GAME}, final clue: the final clue is missing`]],
    [
      'too few pictures',
      ({ game, pictures }) => {
        delete clueIn(game, 0, 0, 1).picture
        pictures.shift()
      },
      [`${GAME}: there are 2 picture clues, and a game has 3 to 5`],
    ],
    [
      'two pictures in a category',
      ({ game, pictures }) => {
        clueIn(game, 0, 0, 2).picture = samplePicture('board-1-category-4.jpg')
        pictures.push({ name: 'board-1-category-4.jpg', bytes: 1000, isImage: true })
      },
      [`${GAME}, board 1, category 1: there is more than one picture clue`],
    ],
    [
      'an unused file',
      ({ pictures }) => void pictures.push({ name: 'notes.txt', bytes: 10, isImage: true }),
      ['bank/game-01/notes.txt: no clue uses this file'],
    ],
    [
      'an empty picture',
      ({ pictures }) => void (pictures[0]!.bytes = 0),
      ['bank/game-01/board-1-category-1.jpg: the picture is empty'],
    ],
    [
      'a file that isn’t a picture',
      ({ pictures }) => void (pictures[0]!.isImage = false),
      ['bank/game-01/board-1-category-1.jpg: the file isn’t the kind of picture its name says'],
    ],
    [
      'a picture over 1 MB',
      ({ pictures }) => void (pictures[0]!.bytes = 1_000_001),
      ['bank/game-01/board-1-category-1.jpg: the picture is over 1 MB'],
    ],
  ])('%s', (_, breakIt, expected) => {
    expect(problemsAfter(breakIt)).toEqual(expected)
  })
})

describe('a game with a rotating mix of topics', () => {
  const ROTATING_GAME = 'bank/game-11/game.json'
  const ROTATING_BOARDS: [Topic[], Topic[]] = [
    ['television', 'food and cooking', 'brands', 'animals', 'sayings', 'everyday knowledge'],
    ['wordplay', 'Olympics', 'music', 'science', 'history', 'celebrities'],
  ]

  function rotatingFolder() {
    const { game } = sampleFolder(11)
    game.mix = 'rotating'
    game.final.topic = 'travel'
    game.boards.forEach((categories, board) =>
      categories.forEach((category, position) => {
        category.topic = ROTATING_BOARDS[board]![position]!
        category.clues.forEach(clue => delete clue.picture)
      }),
    )
    const pictured = game.boards.flatMap((categories, board) =>
      categories.slice(0, 4).map(({ clues }, position) => ({ clue: clues[2]!, file: `board-${board + 1}-category-${position + 1}.jpg` })),
    )
    for (const { clue, file } of pictured) clue.picture = samplePicture(file)
    return { folder: 'game-11', game, pictures: pictured.map(({ file }) => ({ name: file, bytes: 1000, isImage: true })) }
  }

  const problemsAfterRotating = (breakIt: (sample: ReturnType<typeof rotatingFolder>) => void) => {
    const sample = rotatingFolder()
    breakIt(sample)
    return problemsIn([sample])
  }

  test('is valid beside the original games', () => {
    expect(problemsIn([sampleFolder(1), rotatingFolder()])).toEqual([])
  })

  test('has to say so, or the original rules apply', () => {
    const problems = problemsAfterRotating(({ game }) => delete game.mix)
    expect(problems).toContain(`${ROTATING_GAME}, board 1, category 1: the topic isn’t one of the original 12`)
    expect(problems).toContain(`${ROTATING_GAME}: the topic NBA is used 0 times instead of once`)
    expect(problems).toContain(`${ROTATING_GAME}: there are 8 picture clues, and a game has 3 to 5`)
  })

  test('can’t replace one of the first ten, which keep the original rules', () => {
    const problems = problemsIn([{ ...rotatingFolder(), folder: 'game-10', game: { ...rotatingFolder().game, number: 10 } }])
    expect(problems).toContain('bank/game-10/game.json: games 1 to 10 can’t have a rotating mix')
    expect(problems).toContain('bank/game-10/game.json: the topic NBA is used 0 times instead of once')
  })

  test.each<[string, (sample: ReturnType<typeof rotatingFolder>) => void, string[]]>([
    ['an unknown mix', ({ game }) => Object.assign(game, { mix: 'random' }), ['the mix can only be “rotating”']],
    ['a topic outside the pool', ({ game }) => Object.assign(game.final, { topic: 'weather' }), ['final clue: the topic isn’t in the pool']],
    ['a repeated topic', ({ game }) => void (categoryIn(game, 1, 0).topic = 'brands'), ['the topic brands is used 2 times']],
    ['a final on a board’s topic', ({ game }) => void (game.final.topic = 'music'), ['the topic music is used 2 times']],
    [
      'four sports and history categories',
      ({ game }) => {
        categoryIn(game, 0, 0).topic = 'NFL'
        categoryIn(game, 0, 1).topic = 'US presidents'
      },
      ['there are 4 sports and history categories, and a rotating game has up to 3'],
    ],
    [
      'three sports and history categories on one board',
      ({ game }) => void (categoryIn(game, 1, 0).topic = 'NBA'),
      ['board 2: there are more than two sports and history categories'],
    ],
    [
      'too few pictures',
      ({ game, pictures }) => {
        delete clueIn(game, 0, 0, 2).picture
        pictures.shift()
      },
      ['there are 7 picture clues, and a game has 8 to 10'],
    ],
    [
      'two pictures in a category',
      ({ game, pictures }) => {
        clueIn(game, 0, 0, 3).picture = samplePicture('board-1-category-5.jpg')
        pictures.push({ name: 'board-1-category-5.jpg', bytes: 1000, isImage: true })
      },
      ['board 1, category 1: there is more than one picture clue'],
    ],
    ['a missing clue', ({ game }) => void categoryIn(game, 0, 5).clues.pop(), ['board 1, category 6: there are 4 clues instead of 5']],
    ['a missing category', ({ game }) => void game.boards[1].pop(), ['board 2: there aren’t 6 categories']],
    ['no final clue', ({ game }) => void Reflect.deleteProperty(game, 'final'), ['final clue: the final clue is missing']],
  ])('%s is reported', (_, breakIt, expected) => {
    expect(problemsAfterRotating(breakIt)).toEqual(
      expected.map(problem => `${ROTATING_GAME}${/^(board|final clue)/.test(problem) ? ', ' : ': '}${problem}`),
    )
  })

  test('a single board is reported', () => {
    expect(problemsAfterRotating(({ game }) => void Object.assign(game, { boards: [game.boards[0]] }))).toContain(
      `${ROTATING_GAME}: there aren’t 2 boards`,
    )
  })
})

describe('repeats and giveaways', () => {
  const answerTwice = (one: Partial<Clue>, other: Partial<Clue>) => {
    const games = [sampleFolder(1), sampleFolder(2)] as const
    Object.assign(clueIn(games[0].game, 0, 0, 0), one)
    Object.assign(clueIn(games[1].game, 1, 5, 4), other)
    return problemsIn([...games])
  }
  const REPEATED = [
    'bank/game-02/game.json, board 2, category 6, $2,000: the answer repeats bank/game-01/game.json, board 1, category 1, $200',
  ]

  test.each<[string, Partial<Clue>, Partial<Clue>]>([
    ['with other punctuation and an article', { answer: 'The Beatles!' }, { answer: 'beatles' }],
    ['with other accents', { answer: 'Beyoncé' }, { answer: 'Beyonce' }],
    ['as another accepted name', { answer: 'John Kennedy', accept: ['JFK'] }, { answer: 'JFK' }],
  ])('an answer repeats %s', (_, one, other) => {
    expect(answerTwice(one, other)).toEqual(REPEATED)
  })

  test('a shared surname isn’t a repeat', () => {
    expect(answerTwice({ answer: 'George Washington', accept: ['Washington'] }, { answer: 'Washington' })).toEqual([])
  })

  test('a title can’t repeat in another game', () => {
    const games = [sampleFolder(1), sampleFolder(2)] as const
    categoryIn(games[1].game, 0, 0).title = categoryIn(games[0].game, 0, 1).title.toUpperCase()
    expect(problemsIn([...games])).toEqual([
      'bank/game-02/game.json, board 1, category 1: the title repeats bank/game-01/game.json, board 1, category 2',
    ])
  })

  const withAnswer = (answer: string, changes: (game: BankGame) => void) =>
    problemsAfter(({ game }) => {
      clueIn(game, 0, 0, 0).answer = answer
      changes(game)
    })

  test('a clue can’t contain another answer in the game', () => {
    expect(withAnswer('Paris', game => void (clueIn(game, 1, 2, 1).text = 'It is north of Paris'))).toEqual([
      `${CLUE}: the clue text gives away the answer at board 1, category 1, $200`,
    ])
  })

  test('a title can’t contain an answer', () => {
    expect(withAnswer('The Moon', game => void (categoryIn(game, 0, 0).title = 'To the Moon'))).toEqual([
      `${GAME}, board 1, category 1: the title gives away the answer at board 1, category 1, $200`,
    ])
  })

  test.each([
    ['a longer word', 'Cars', 'Carson lives here'],
    ['an ordinary word with the same spelling', 'Prince', 'He was a prince of Denmark'],
    ['a very short title', 'It', 'It is a city'],
  ])('%s doesn’t give an answer away', (_, answer, text) => {
    expect(withAnswer(answer, game => void (clueIn(game, 1, 2, 1).text = text))).toEqual([])
  })
})

describe('doubts for a person to judge', () => {
  const doubtsAfter = (one: Partial<Clue>, other: Partial<Clue>) => {
    const sample = sampleFolder()
    Object.assign(clueIn(sample.game, 0, 0, 0), one)
    Object.assign(clueIn(sample.game, 1, 2, 1), other)
    expect(problemsIn([sample])).toEqual([])
    return findDoubts([sample], TODAY).map(describeProblem)
  }
  const team = { answer: 'Springfield Otters', accept: ['Otters'] }

  test('a short name in another clue', () => {
    expect(doubtsAfter(team, { text: 'The Otters play here' })).toEqual([
      `${CLUE}: the clue text may give away the answer at board 1, category 1, $200`,
    ])
  })

  test('a wording accepted for two answers', () => {
    expect(doubtsAfter(team, { answer: 'Shelbyville Otters', accept: ['Otters'] })).toEqual([
      `${CLUE}: an accepted wording also fits ${GAME}, board 1, category 1, $200`,
    ])
  })
})
