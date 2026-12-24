const CODE_CHARACTERS = 'CDFHJKMNPQRTVWXY3479'
export const CODE_LENGTH = 5

const codePattern = new RegExp(`^[${CODE_CHARACTERS}]{${CODE_LENGTH}}$`)

export function newCode(): string {
  const draws = crypto.getRandomValues(new Uint32Array(CODE_LENGTH))
  return Array.from(draws, draw => CODE_CHARACTERS[draw % CODE_CHARACTERS.length]).join('')
}

export function parseCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '')
  return codePattern.test(code) ? code : null
}
