type Props = {
  gameNumbers: number[]
  playedGames: number[]
  chosen: number | undefined
  onChoose: (gameNumber: number) => void
}

export function GameChoice({ gameNumbers, playedGames, chosen, onChoose }: Props) {
  return (
    <select value={chosen} onChange={event => onChoose(Number(event.target.value))}>
      {gameNumbers.map(number => (
        <option key={number} value={number}>
          {number}{playedGames.includes(number) && ' (played)'}
        </option>
      ))}
    </select>
  )
}
