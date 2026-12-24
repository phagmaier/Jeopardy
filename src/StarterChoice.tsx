type Props = { label: string; isStarter: boolean; onChoose: () => void }

export function StarterChoice({ label, isStarter, onChoose }: Props) {
  return (
    <label className="starter" title={`${label} goes first`}>
      <input type="radio" name="starter" aria-label={`${label} starts`} checked={isStarter} onChange={onChoose} />
      <svg aria-hidden="true" viewBox="0 0 28 28" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="m14 2 3.9 7.8 8.6 1.3-6.3 6.1 1.5 8.6-7.7-4.1-7.7 4.1 1.5-8.6-6.3-6.1 8.6-1.3Z" />
      </svg>
      {isStarter && <span>Starts</span>}
    </label>
  )
}
