// A reference value in an auto table cell: a choice or a relation as the API sends it,
// {id, value, label} or {id, label}. It is shown by its label, never as JSON. Used by AutoTable only.
export function isReferenceValue (value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const keys = Object.keys(value)
  return keys.includes('label') && (keys.includes('id') || keys.includes('value')) && keys.every(key => ['id', 'value', 'label'].includes(key))
}
