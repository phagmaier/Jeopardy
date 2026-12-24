import { pictureUrl } from '../bank/bank.ts'
import type { Category } from '../bank/format.ts'
import { type Game, type GameState, type OpenClue, clueValue, dailyDoubleBetLimits, needsBet } from '../game/game.ts'
import { money } from '../game/money.ts'
import { CluePanel } from './CluePanel.tsx'

type Props = { game: Game; state: GameState; open: OpenClue; category: Category | undefined }

export function OpenClueOnBoard({ game, state, open, category }: Props) {
  const clue = category?.clues[open.row]
  if (!category || !clue) return null
  const bettor = open.bettor === null ? undefined : (game.players[open.bettor] ?? '')
  if (open.bettor !== null && needsBet(open)) {
    const { min, max } = dailyDoubleBetLimits(state, open.bettor)
    return (
      <section className="board-panel board-message">
        <p>{category.title}</p>
        <h1>Daily Double</h1>
        <p>
          {bettor} bets from {money(min)} to {money(max)}
        </p>
      </section>
    )
  }
  return (
    <CluePanel
      heading={`${category.title}, ${money(clueValue(state.board, open.row))}`}
      detail={bettor === undefined ? undefined : `Daily Double: ${bettor} bets ${money(open.stake ?? 0)}`}
      clue={clue}
      pictureSource={clue.picture && pictureUrl(game.gameNumber, clue.picture.file)}
      answerShown={open.answerShown}
      countdown={game.countdown}
    />
  )
}
