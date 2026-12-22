import { describe, it, expect } from 'vitest'
import { isReferenceValue } from './cellRefs'

describe('isReferenceValue', () => {
  it('recognises choice and relation references', () => {
    expect(isReferenceValue({ id: 'low', value: 'low', label: 'Low' })).toBe(true)
    expect(isReferenceValue({ id: 3, label: 'Ana' })).toBe(true)
  })

  it('does not take other objects, arrays or text', () => {
    expect(isReferenceValue({ a: 1 })).toBe(false)
    expect(isReferenceValue({ id: 1, label: 'x', url: 'y' })).toBe(false)
    expect(isReferenceValue([{ id: 1, label: 'x' }])).toBe(false)
    expect(isReferenceValue('Low')).toBe(false)
    expect(isReferenceValue({})).toBe(false)
  })
})
