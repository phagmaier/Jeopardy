const MAX_NAMED = 2

export function ChampionGreeting({ champions }: { champions: string[] }) {
  return (
    <p className="champion-greeting" role="status">
      {champions.length > MAX_NAMED && <span>Welcome back, all {champions.length} defending champions!</span>}
      {champions.length > 0 && champions.length <= MAX_NAMED && (
        <span>
          Welcome back, defending {champions.length === 1 ? 'champion' : 'champions'} <strong>{champions.join(' & ')}</strong>!
        </span>
      )}
    </p>
  )
}
