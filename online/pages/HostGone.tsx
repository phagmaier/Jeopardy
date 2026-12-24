import { useEffect, useState } from 'react'

const REFRESH_GRACE_MS = 3000

export function HostGone({ code, className = '' }: { code?: string; className?: string }) {
  const [isShown, setShown] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => setShown(true), REFRESH_GRACE_MS)
    return () => clearTimeout(timeout)
  }, [])

  if (!isShown) return null
  return (
    <p className={`host-gone ${className}`} role="status">
      The host is disconnected. The game will wait. {code && <a href={`/${code}/host`}>Take over</a>}
    </p>
  )
}
