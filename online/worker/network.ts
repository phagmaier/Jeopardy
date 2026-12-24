export function networkOf(address: string): string {
  if (!address.includes(':')) return address
  const [start = ''] = address.toLowerCase().split('::')
  return [...start.split(':').filter(Boolean), '0', '0', '0', '0'].slice(0, 4).join(':')
}
