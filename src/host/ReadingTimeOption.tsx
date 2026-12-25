type Props = { isHostPlaying: boolean; hasReadingTime: boolean; note?: string; onChoose: (hasReadingTime: boolean) => void }

export function ReadingTimeOption({ isHostPlaying, hasReadingTime, note, onChoose }: Props) {
  const name = <span><strong>Reading time</strong>{note && <small>{note}</small>}</span>
  if (isHostPlaying) return <p className="host-option">{name}<span className="always-on">On while you play</span></p>
  return (
    <label className="host-option">
      {name}
      <input className="switch" type="checkbox" role="switch" checked={hasReadingTime} onChange={event => onChoose(event.target.checked)} />
    </label>
  )
}
