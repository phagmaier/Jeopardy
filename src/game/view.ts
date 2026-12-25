import type { BankGame, Clue, Picture } from '../bank/format.ts'
import { type Award, awardsOf } from './awards.ts'
import { type Game, type GameState, isAnswerComing, isAnswerVisible, stateOf } from './game.ts'
import { type Look, looksOf } from './looks.ts'

export type Audience = 'host' | 'board'
export type PictureCredit = Pick<Picture, 'author' | 'license' | 'source' | 'changes'>
export type PictureView = { url: string; description: string; credit: PictureCredit | null }
export type AnswerNotes = Pick<Clue, 'accept' | 'source' | 'checked'>
export type AnswerView = { text: string; notes: AnswerNotes | null }
export type ClueContent = { text: string; picture: PictureView | null; answer: AnswerView | null }
export type ClueView = { title: string; content: ClueContent | null }

export type GameView = {
  players: string[]
  looks: Look[]
  isHostPlaying: boolean
  hasReadingTime: boolean
  step: number
  state: GameState
  categories: string[]
  clue: ClueView | null
  isAnswerComing: boolean
  writtenAnswer: string | null
  awards: Award[]
}

type CurrentClue = { title: string; clue: Clue; isReadable: boolean; isHostPlaying: boolean }

function currentClue({ open, final }: GameState, bank: BankGame): CurrentClue | null {
  if (open) {
    const { title, clues } = bank.boards[open.board][open.category]!
    return {
      title,
      clue: clues[open.row]!,
      isReadable: open.dailyDouble?.bet !== null,
      isHostPlaying: open.isHostPlaying,
    }
  }
  if (!final || final.phase === 'result') return null
  return {
    ...bank.final,
    isReadable: final.phase !== 'category',
    isHostPlaying: final.phase !== 'category' && final.isHostPlaying,
  }
}

function answerFor(audience: Audience, { clue, isHostPlaying }: CurrentClue, isRevealed: boolean): AnswerView | null {
  if (!isRevealed && (audience !== 'host' || isHostPlaying)) return null
  const { answer, accept, source, checked } = clue
  return { text: answer, notes: audience === 'host' ? { accept, source, checked } : null }
}

const playerOnShow = ({ final }: GameState) =>
  final?.phase === 'marking' && final.bet !== null ? final.order[0] : undefined

export function viewOf(
  game: Game,
  bank: BankGame,
  audience: Audience,
  now: number,
  showPicture: (picture: Picture, isRevealed: boolean) => PictureView,
  writtenAnswerBy: (player: number) => string | null = () => null,
): GameView {
  const { players, isHostPlaying, hasReadingTime, steps } = game
  const titles = bank.boards.map(categories => categories.map(({ title }) => title))
  const state = stateOf(game)
  const current = currentClue(state, bank)
  const isRevealed = isAnswerVisible(state, now)
  const picture = current?.clue.picture
  const onShow = playerOnShow(state)
  return {
    players,
    looks: looksOf(game),
    isHostPlaying,
    hasReadingTime,
    step: steps.length,
    state,
    categories: titles[state.board]!,
    clue: current && {
      title: current.title,
      content: current.isReadable
        ? {
            text: current.clue.text,
            picture: picture ? showPicture(picture, isRevealed) : null,
            answer: answerFor(audience, current, isRevealed),
          }
        : null,
    },
    isAnswerComing: isAnswerComing(state, now),
    writtenAnswer: onShow === undefined ? null : writtenAnswerBy(onShow),
    awards: state.final?.phase === 'result' ? awardsOf(game, titles) : [],
  }
}

export function pictureOnShow(game: Game, bank: BankGame): string | null {
  const current = currentClue(stateOf(game), bank)
  return (current?.isReadable && current.clue.picture?.file) || null
}

export function onDeviceClock(view: GameView, aheadOfServer: number): GameView {
  const { open, final } = view.state
  const onDevice = (time: number | null) => (time === null ? null : time + aheadOfServer)
  return {
    ...view,
    state: {
      ...view.state,
      open: open && { ...open, buzzersOpenAt: onDevice(open.buzzersOpenAt), endsAt: onDevice(open.endsAt) },
      answerAt: onDevice(view.state.answerAt),
      final: final?.phase === 'writing' ? { ...final, endsAt: final.endsAt + aheadOfServer } : final,
    },
  }
}
