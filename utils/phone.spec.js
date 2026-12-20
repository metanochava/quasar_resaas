import { describe, it, expect } from 'vitest'
import { normalizePhone, isValidE164, splitE164 } from './phone'

// The same table is asserted by the backend (django_resaas fields tests):
// the two sides must store the same value for the same typed text.
const PARITY = [
  ['+258 84 123 4567', '+258841234567'],
  ['84 123 4567', '+258841234567'],
  ['084 123 4567', '+258841234567'],
  ['258841234567', '+258841234567'],
  ['00258841234567', '+258841234567'],
  ['+351 912 345 678', '+351912345678'],
  ['+1 (202) 555-0100', '+12025550100'],
  ['84123', '84123'],
]

describe('phone normalisation (same rules as the backend)', () => {
  it.each(PARITY)('normalises %s to %s', (typed, stored) => {
    expect(normalizePhone(typed, '258')).toBe(stored)
  })

  it('accepts 7 to 15 digits in E.164, like the backend', () => {
    expect(isValidE164('+2588412')).toBe(true)
    expect(isValidE164('+258841234567')).toBe(true)
    expect(isValidE164('+25884')).toBe(false)
    expect(isValidE164('+0123456')).toBe(false)
  })

  it('splits by the longest dial code', () => {
    expect(splitE164('+12025550100')).toEqual({ dial: '1', national: '2025550100' })
    expect(splitE164('+351912345678')).toEqual({ dial: '351', national: '912345678' })
  })
})
