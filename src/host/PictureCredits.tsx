import { useEffect, useRef } from 'react'
import { bankGame, gameNumbers } from '../bank/bank.ts'
import { FINAL_CLUE_PLACE, cluePlace } from '../bank/cluePlace.ts'
import type { Clue, Picture } from '../bank/format.ts'

type Props = { playedGames: number[]; onClose: () => void }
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

export function PictureCredits({ playedGames, onClose }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <main className="picture-credits">
      <h1 ref={heading} tabIndex={-1}>
        Picture credits
      </h1>
      <p>Credits can give answers away, so a game’s credits appear here once it has been played.</p>
      <button onClick={onClose}>Back</button>
      {gameNumbers.map(number => (
        <section key={number}>
          <h2>Game {number}</h2>
          {playedGames.includes(number) ? (
            <ul className="picture-credits-list">
              {picturesIn(number).map(({ place, picture }) => (
                <li key={place}>
                  <strong>{sentenceCase(place)}</strong>
                  <span>
                    {picture.author}, {picture.license}
                    {picture.changes && ` (${picture.changes})`}
                  </span>
                  <a href={picture.source} target="_blank" rel="noreferrer">
                    Source<span className="visually-hidden"> of the picture at {place}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>Not played yet.</p>
          )}
        </section>
      ))}
    </main>
  )
}
