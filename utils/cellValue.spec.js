import { describe, it, expect } from 'vitest'
import { isHexColor, isE164, countryOfE164, flagOfE164 } from './cellValue'
import { isJsonValue, isHtmlValue, plainText } from './cellKinds'
import { isFileValue } from './cellFiles'

describe('cellValue', () => {
  it('recognises hex colours only', () => {
    expect(isHexColor('#1976D2')).toBe(true)
    expect(isHexColor('#abc')).toBe(true)
    expect(isHexColor('1976D2')).toBe(false)
    expect(isHexColor('red')).toBe(false)
    expect(isHexColor(null)).toBe(false)
  })

  it('recognises E.164 phone numbers only', () => {
    expect(isE164('+258841234567')).toBe(true)
    expect(isE164('841234567')).toBe(false)
    expect(isE164('+0123')).toBe(false)
  })

  it('finds the country by the longest dial code', () => {
    expect(countryOfE164('+258841234567').iso2).toBe('MZ')
    expect(countryOfE164('+351912345678').iso2).toBe('PT')
    expect(countryOfE164('+999123456789')).toBeNull()
    expect(flagOfE164('+258841234567')).toBe('🇲🇿')
  })

  it('recognises JSON values and rich text', () => {
    expect(isJsonValue({ a: 1 })).toBe(true)
    expect(isJsonValue('[1, 2]')).toBe(true)
    expect(isJsonValue('{bad')).toBe(false)
    expect(isJsonValue('plain text')).toBe(false)
    expect(isHtmlValue('<p>Olá <strong>mundo</strong></p>')).toBe(true)
    expect(isHtmlValue('5 < 6 and 7 > 2')).toBe(false)
    expect(plainText('<p>Olá <strong>mundo</strong></p>')).toBe('Olá mundo')
  })

  it('recognises stored files of every kind, not relations or plain text', () => {
    expect(isFileValue({ url: 'https://x/a.pdf', name: 'a.pdf' })).toBe(true)
    expect(isFileValue({ file: { url: 'https://x/b' } })).toBe(true)
    expect(isFileValue('https://x/media/clip.mp4')).toBe(true)
    expect(isFileValue('https://example.com/page.html')).toBe(false)
    expect(isFileValue({ id: 3, label: 'Ana' })).toBe(false)
    expect(isFileValue('Ana Costa')).toBe(false)
  })
})
