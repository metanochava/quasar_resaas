import { COUNTRIES } from './countries'

// Mirrors django_resaas.fields.phone (the backend is the source of truth):
// a leading "+", a first digit 1-9, then 6 to 14 more digits (7 to 15 in total).
const E164_RE = /^\+[1-9]\d{6,14}$/

// Used when no country is given; the backend default comes from the schema
// (props.defaultDial of s-phone, PHONE_DEFAULT_COUNTRY_CODE).
export const DEFAULT_DIAL = '258'

export function toE164 (dial, national) {
  const digits = String(national || '').replace(/\D/g, '')
  if (!dial || !digits) return ''
  return `+${dial}${digits}`
}

export function isValidE164 (value) {
  return E164_RE.test(String(value || ''))
}

// Same rules as django_resaas.fields.phone.normalize_phone, in the same order:
// separators out; "00" -> "+"; a number that already has "+" (or is not all digits)
// is kept; a 10-digit trunk form "0NNNNNNNNN" and a 9-digit national number take the
// default country code; the country code typed without "+" is completed with "+".
export function normalizePhone (value, dial = DEFAULT_DIAL) {
  if (value === null || value === undefined) return value
  const number = String(value).replace(/[\s().-]/g, '')
  if (number.startsWith('00')) return '+' + number.slice(2)
  if (number.startsWith('+') || !/^\d*$/.test(number)) return number
  if (number.startsWith('0') && number.length === 10) return '+' + dial + number.slice(1)
  if (number.length === 9) return '+' + dial + number
  if (number.startsWith(dial) && number.length === dial.length + 9) return '+' + number
  return number
}

// Best-effort split of an existing "+<dial><national>" number into
// { dial, national }, matching the longest known dial code first
// (needed because some codes are prefixes of others, e.g. +1 vs +12xx).
export function splitE164 (value, defaultDial = DEFAULT_DIAL) {
  const raw = String(value || '').trim()
  if (!raw.startsWith('+')) return { dial: defaultDial, national: raw.replace(/\D/g, '') }

  const digits = raw.slice(1)

  const dials = [...new Set(COUNTRIES.map(c => c.dial))]
    .sort((a, b) => b.length - a.length)

  for (const dial of dials) {
    if (digits.startsWith(dial)) {
      return { dial, national: digits.slice(dial.length) }
    }
  }

  return { dial: defaultDial, national: digits }
}
