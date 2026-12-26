export const valueOf = (field) => (field && typeof field === 'object' ? field.value : field)
export const labelOf = (field) => (field && typeof field === 'object' ? field.label : field)

// Manchester colours
export const LEVELS = [
  { value: 1, label: 'Immediate', color: 'red-8' },
  { value: 2, label: 'Very urgent', color: 'orange-9' },
  { value: 3, label: 'Urgent', color: 'yellow-9' },
  { value: 4, label: 'Standard', color: 'green-8' },
  { value: 5, label: 'Non-urgent', color: 'blue-8' },
]
export const levelOf = (ticket) => LEVELS.find((level) => level.value === valueOf(ticket?.clinical_level)) || null

export const CANCEL_REASONS = [
  { value: 'left', label: 'Left without being served' },
  { value: 'duplicate', label: 'Duplicate ticket' },
  { value: 'mistake', label: 'Issued by mistake' },
  { value: 'other', label: 'Other' },
]

export function duration(seconds) {
  if (seconds === null || seconds === undefined) return '–'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
}

export const minutesSince = (date, now = Date.now()) =>
  (date ? Math.max(0, Math.floor((now - new Date(date).getTime()) / 60000)) : null)
