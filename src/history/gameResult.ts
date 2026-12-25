import type { BankGame } from '../bank/format.ts'
import { answersIn } from '../game/awards.ts'
import { type Game, type GameOptions, statesOf } from '../game/game.ts'

export type TopicTally = { topic: string; right: number; missed: number }
export type PlayerResult = { name: string; score: number; topics: TopicTally[] }
export type GameResult = Pick<GameOptions, 'rules' | 'length'> & {
  id: string
  finishedAt: number
  gameNumber: number
  players: PlayerResult[]
}

type TopicAnswer = { topic: string; isRight: boolean }

export const resultId = ({ id, gameNumber, players, starter, dailyDoubles }: Game) =>
  id ?? JSON.stringify([gameNumber, players, starter, dailyDoubles[1]])

function talliesOf(answers: TopicAnswer[]): TopicTally[] {
  const topics = [...new Set(answers.map(({ topic }) => topic))]
  return topics.map(topic => {
    const marks = answers.filter(answer => answer.topic === topic)
    const right = marks.filter(({ isRight }) => isRight).length
    return { topic, right, missed: marks.length - right }
  })
}

export function resultOf(game: Game, bank: BankGame, finishedAt: number): GameResult | null {
  const { gameNumber, rules, length } = game
  const states = statesOf(game)
  const { scores, final } = states.at(-1)!
  if (final?.phase !== 'result') return null
  const topics = bank.boards.map(categories => categories.map(({ topic }) => topic))
  const answers = answersIn(states, topics)
  const players = game.players.map((name, player) => {
    const own = answers.filter(answer => answer.player === player)
    const topicAnswers = own.map(({ category, isRight }) => ({ topic: category ?? bank.final.topic, isRight }))
    return { name, score: scores[player]!, topics: talliesOf(topicAnswers) }
  })
  return { id: resultId(game), finishedAt, gameNumber, rules, length, players }
}
