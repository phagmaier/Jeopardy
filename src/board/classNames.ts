export const classNames = (...names: (string | false | null)[]) => names.filter(Boolean).join(' ')
