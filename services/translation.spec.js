import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// tdc() matches keys without case; a capitalised text keeps its capital in
// the translation ("Exam request result" -> "Resultado de pedido de exame")
const map = {
  'exam request result': 'resultado de pedido de exame',
  save: 'Gravar',
  'download {format}': 'Descarregar {format}'
}

vi.mock('../stores/LanguageStore', () => ({ useLanguageStore: () => ({ TraducaoMap: map }) }))
vi.mock('../stores/UserStore', () => ({ useUserStore: () => ({ Language: { code: 'pt-pt' } }) }))

import { tdc, capitalizeLike, fill } from './translation'

beforeEach(() => setActivePinia(createPinia()))

describe('tdc() capitalisation', () => {
  it('capitalises the translation of a capitalised text', () => {
    expect(tdc('Exam request result')).toBe('Resultado de pedido de exame')
  })

  it('keeps a lower-case translation for a lower-case text (mid-sentence)', () => {
    expect(tdc('exam request result')).toBe('resultado de pedido de exame')
  })

  it('never lowers a translation that is already capitalised', () => {
    expect(tdc('save')).toBe('Gravar')
  })

  it('returns the text itself when there is no translation', () => {
    expect(tdc('Unknown text')).toBe('Unknown text')
  })

  it('capitalizeLike ignores texts that do not start with a letter', () => {
    expect(capitalizeLike('1 item', 'um item')).toBe('um item')
  })
})

describe('tdc() named placeholders', () => {
  it('fills the placeholders of the translation', () => {
    expect(tdc('Download {format}', { format: 'CSV' })).toBe('Descarregar CSV')
  })

  it('fills the placeholders of the English text when there is no translation', () => {
    expect(tdc('Import {format}', { format: 'CSV' })).toBe('Import CSV')
  })

  it('keeps the placeholder as written when the value is missing', () => {
    expect(tdc('Download {format}')).toBe('Descarregar {format}')
  })
})

describe('fill()', () => {
  it('replaces each {name} with its value', () => {
    expect(fill('Hello {first} {last}', { first: 'Ana', last: 'Silva' })).toBe('Hello Ana Silva')
  })

  it('keeps a placeholder without a value as written', () => {
    expect(fill('Hello {who}', { name: 'Ana' })).toBe('Hello {who}')
  })

  it('changes nothing without parameters', () => {
    expect(fill('Hello {who}', null)).toBe('Hello {who}')
    expect(fill('Plain text')).toBe('Plain text')
  })

  it('ignores a non-object second argument (tdc used as a callback)', () => {
    expect(['Save'].map(fill)).toEqual(['Save'])
  })

  it('leaves non-string values alone', () => {
    expect(fill(undefined, { a: 1 })).toBeUndefined()
    expect(fill(null, { a: 1 })).toBeNull()
  })
})
