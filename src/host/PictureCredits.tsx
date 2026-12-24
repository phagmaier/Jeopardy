import { useRef } from 'react'
import { bankGame, gameNumbers } from '../bank/bank.ts'
import { FINAL_CLUE_PLACE, cluePlace } from '../bank/cluePlace.ts'
import type { Clue, Picture } from '../bank/format.ts'

type PlacedPicture = { place: string; picture: Picture }

const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const placedPicture = (place: string, { picture }: Clue): PlacedPicture[] => (picture ? [{ place, picture }] : [])

function picturesIn(number: number): PlacedPicture[] {
  const game = bankGame(number)
  if (!game) return []
  const onBoards = game.boards.flatMap((categories, board) =>
    categories.flatMap(({ clues }, category) =>
      clues.flatMap((clue, row) => placedPicture(cluePlace(board, category, row), clue)),
    ),
  )
  return [...onBoards, ...placedPicture(FINAL_CLUE_PLACE, game.final.clue)]
}

export function PictureCredits({ playedGames }: { playedGames: number[] }) {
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
            <h3>Game {number}</h3>
            <ul>
              {picturesIn(number).map(({ place, picture }) => (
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
