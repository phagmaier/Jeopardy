import { pictureUrl } from '../bank/bank.ts'
import type { FinalClue } from '../bank/format.ts'
import type { FinalClueState, Game } from '../game/game.ts'
import { money } from '../game/money.ts'
import { CluePanel } from './CluePanel.tsx'
import { FittedText } from './FittedText.tsx'

type Props = { game: Game; final: FinalClueState; content: FinalClue }

export function FinalOnBoard({ game, final, content: { title, clue } }: Props) {
  if (!final.isOpen) {
    return (
      <section className="board-panel board-message">
        <p>The final clue</p>
        <h1>
          <FittedText text={title} wraps />
        </h1>
        <p>Write down a bet, from $0 to your score</p>
        <ul className="board-names">
          {game.players.map(
            (name, player) =>
              final.participants.includes(player) && (
                <li key={name}>
                  <FittedText text={name} />
                </li>
              ),
          )}
        </ul>
      </section>
    )
  }
  return (
    <CluePanel
      heading={`Final clue: ${title}`}
      clue={clue}
      pictureSource={clue.picture && pictureUrl(game.gameNumber, clue.picture.file)}
      answerShown={final.answerShown}
      countdown={game.countdown}
    >
      {final.answerShown && (
        <ul className="board-marks">
          {final.marks.map(({ player, bet, isRight }) => (
            <li key={player}>
              <FittedText text={game.players[player] ?? ''} />
              <strong>{isRight ? `Right, +${money(bet)}` : `Wrong, ${money(-bet)}`}</strong>
            </li>
          ))}
        </ul>
      )}
    </CluePanel>
  )
}
