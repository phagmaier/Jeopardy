import type { PictureCredit as Credit } from './game/view.ts'

export function PictureCredit({ credit: { author, license, source, changes } }: { credit: Credit }) {
  return (
    <p className="picture-credit">
      Picture: <a href={source} target="_blank" rel="noreferrer">{author}</a>, {license}{changes && ` (${changes})`}
    </p>
  )
}
