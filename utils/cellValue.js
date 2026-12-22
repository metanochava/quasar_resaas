// Detects colour and phone values in an auto table cell, from the value itself.
// Used by AutoTable only; the form widgets (s-color-field, s-phone) are unchanged.
import { COUNTRIES, isoToFlag } from './countries'

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const E164 = /^\+[1-9]\d{6,14}$/

export function isHexColor (value) {
  return typeof value === 'string' && HEX_COLOR.test(value.trim())
}

export function isE164 (value) {
  return typeof value === 'string' && E164.test(value.trim())
}

// The country of an E.164 number: the longest dial code that matches its start.
export function countryOfE164 (value) {
  if (!isE164(value)) return null
  const digits = value.trim().slice(1)
  let found = null
  for (const country of COUNTRIES) {
    if (digits.startsWith(country.dial) && (!found || country.dial.length > found.dial.length)) {
      found = country
    }
  }
  return found
}

export function flagOfE164 (value) {
  const country = countryOfE164(value)
  return country ? isoToFlag(country.iso2) : ''
}
