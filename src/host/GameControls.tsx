import { bankGame } from '../bank/bank.ts'
import type { BankGame } from '../bank/format.ts'
import { type Game, type GameState, canCorrectScores, isBoardFinished, stateOf } from '../game/game.ts'
import { money } from '../game/money.ts'
import type { HostSession } from '../windows/hostSession.ts'
import { BetweenBoards } from './BetweenBoards.tsx'
import { CluePicker } from './CluePicker.tsx'
import { DailyDoubleBet } from './DailyDoubleBet.tsx'
import { FinalControls } from './FinalControls.tsx'
import { GameFinished } from './GameFinished.tsx'
import { OpenClueControls } from './OpenClueControls.tsx'
import { ScoreCorrection } from './ScoreCorrection.tsx'

type Props = { game: Game; session: HostSession }

export function GameControls({ game, session }: Props) {
  const state = stateOf(game)
  const content = bankGame(game.gameNumber)
  return (
    <>
      <main>{content && <CurrentControls game={game} state={state} content={content} session={session} />}</main>
      <footer className="host-totals">
        <ul>
          {game.players.map((name, player) => (
            <li key={name}>
              {name} <strong>{money(state.scores[player] ?? 0)}</strong>
            </li>
          ))}
        </ul>
        {canCorrectScores(state) && (
          <ScoreCorrection players={game.players} scores={state.scores} onStep={session.take} />
        )}
        <button onClick={session.undo} disabled={game.steps.length === 0}>
          Undo last step
        </button>
      </footer>
    </>
  )
}

type CurrentProps = Props & { state: GameState; content: BankGame }

function CurrentControls({ game, state, content, session }: CurrentProps) {
  const step = game.steps.length
  if (state.isFinished) return <GameFinished game={game} state={state} onNewGame={session.discard} />
  if (state.final) {
    return (
      <FinalControls
        finalClue={content.final}
        game={game}
        state={state}
        final={state.final}
        onStep={session.take}
        onCountDown={session.countDown}
      />
    )
  }
  if (isBoardFinished(state)) return <BetweenBoards state={state} step={step} onStep={session.take} />

  const categories = content.boards[state.board] ?? []
  const { open } = state
  if (!open) {
    return (
      <CluePicker
        titles={categories.map(({ title }) => title)}
        picker={game.players[state.picker] ?? ''}
        isHostPlaying={game.isHostPlaying}
        state={state}
        step={step}
        onStep={session.take}
      />
    )
  }
  const category = categories[open.category]
  const clue = category?.clues[open.row]
  if (!category || !clue) return null
  if (open.stake === null && open.bettor !== null) {
    return (
      <DailyDoubleBet
        title={category.title}
        name={game.players[open.bettor] ?? ''}
        state={state}
        bettor={open.bettor}
        step={step}
        onStep={session.take}
      />
    )
  }
  return (
    <OpenClueControls
      title={category.title}
      clue={clue}
      game={game}
      open={open}
      stake={open.stake ?? 0}
      onStep={session.take}
      onCountDown={session.countDown}
    />
  )
}
