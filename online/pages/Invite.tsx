import { useState } from 'react'
import { OpenBoardButton } from './OpenBoardButton.tsx'
import { QrCode } from './QrCode.tsx'

export function Invite({ code }: { code: string }) {
  const [copyLabel, setCopyLabel] = useState('Copy link')
  const link = `${location.origin}/${code}`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopyLabel('Link copied')
    } catch {
      setCopyLabel('Couldn’t copy. Select the link instead')
    }
  }

  return (
    <section className="panel setup invite" aria-labelledby="invite">
      <h2 id="invite">Game code</h2>
      <strong className="room-code">{code}</strong>
      <QrCode text={link} label={`QR code for ${link}`} />
      <p className="room-link">{link}</p>
      <div className="actions">
        <button type="button" onClick={() => void copyLink()}>{copyLabel}</button>
        <OpenBoardButton code={code} />
      </div>
    </section>
  )
}
