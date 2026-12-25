import { useRef } from 'react'
import { bankGame, gameNumbers } from '../bank/bank.ts'
import { FINAL_CLUE_PLACE, cluePlace } from '../bank/cluePlace.ts'
import type { Clue, Picture } from '../bank/format.ts'
import { sentenceCase } from '../sentenceCase.ts'

type PlacedPicture = { place: string; picture: Picture }

const placedPicture = (place: string, { picture }: Clue): PlacedPicture[] => (picture ? [{ place, picture }] : [])

function picturesIn(number: number, isSecondBoardUnseen: boolean): PlacedPicture[] {
  const game = bankGame(number)
  if (!game) return []
  const seenBoards = isSecondBoardUnseen ? game.boards.slice(0, 1) : game.boards
  const onBoards = seenBoards.flatMap((categories, board) =>
    categories.flatMap(({ clues }, category) =>
      clues.flatMap((clue, row) => placedPicture(cluePlace(board, category, row), clue)),
    ),
  )
  return [...onBoards, ...placedPicture(FINAL_CLUE_PLACE, game.final.clue)]
}

type Props = { playedGames: number[]; unseenSecondBoards: number[] }

export function PictureCredits({ playedGames, unseenSecondBoards }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const shown = gameNumbers.filter(number => playedGames.includes(number))
  return (
    <>
      <button type="button" className="credits-button" onClick={() => dialog.current?.showModal()}>Picture credits</button>
      <dialog className="panel credits" ref={dialog} aria-labelledby="credits">
        <h2 id="credits">Picture credits</h2>
        <p>Credits can give answers away, so a game’s credits appear here once it has been played.</p>
        {shown.length === 0 && <p>No games have been played yet.</p>}
        {shown.map(number => (
          <section key={number}>
            <h3>Game {number}{unseenSecondBoards.includes(number) && ', without the second board'}</h3>
            <ul>
              {picturesIn(number, unseenSecondBoards.includes(number)).map(({ place, picture }) => (
                <li key={place}>
                  <strong>{sentenceCase(place)}</strong>
                  <span>
                    {picture.author}, {picture.license}
                    {picture.changes && ` (${picture.changes})`}
                  </span>
                  <a href={picture.source} target="_blank" rel="noreferrer" aria-label={`Source of the picture at ${place}`}>Source</a>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <button type="button" className="primary" onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </>
  )
}
