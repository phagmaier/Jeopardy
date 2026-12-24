import { expect, test } from 'vitest'
import { networkOf } from './network.ts'

test('addresses one person controls together count as one network', () => {
  expect(networkOf('2001:DB8:1:2:3:4:5:6')).toBe(networkOf('2001:db8:1:2::9'))
  expect(networkOf('2001:db8::1')).toBe(networkOf('2001:db8:0:0:5:6:7:8'))
  expect(networkOf('2001:db8:1:3::9')).not.toBe(networkOf('2001:db8:1:2::9'))
  expect(networkOf('192.0.2.1')).not.toBe(networkOf('192.0.2.2'))
})
