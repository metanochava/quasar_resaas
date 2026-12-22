// Detects stored files in an auto table cell. Used by AutoTable only.

// Extensions the file preview can show (image, pdf, video, audio, text).
const PREVIEWABLE = /\.(png|jpe?g|gif|webp|bmp|svg|avif|pdf|mp4|webm|ogv|mov|mp3|wav|ogg|oga|m4a|aac|txt|csv|json|xml|log|md)(\?.*)?$/i

// A stored file: {url, ...} as the API returns it, or a URL string pointing to a previewable file.
export function isFileValue (value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return !!(value.url || value.file || value.arquivo)
  }
  if (typeof value !== 'string') return false
  const text = value.trim()
  return /^(https?:\/\/|\/media\/)/i.test(text) && PREVIEWABLE.test(text)
}
