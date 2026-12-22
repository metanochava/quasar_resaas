// Detects JSON and rich text values in an auto table cell, and gives the plain text of rich text.
// Used by AutoTable, JsonCell and EditorCell.

// A JSON value: an object or array, or a string holding one.
export function isJsonValue (value) {
  if (value && typeof value === 'object') return true
  if (typeof value !== 'string') return false
  const text = value.trim()
  if (!text.startsWith('{') && !text.startsWith('[')) return false
  try {
    const parsed = JSON.parse(text)
    return !!parsed && typeof parsed === 'object'
  } catch {
    return false
  }
}

// A rich text value: an HTML string with block or inline formatting tags.
export function isHtmlValue (value) {
  return typeof value === 'string' && /<\/?(p|div|br|ul|ol|li|strong|em|b|i|u|h[1-6]|span|a|table|blockquote)\b[^>]*>/i.test(value)
}

export function plainText (html) {
  return String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}
