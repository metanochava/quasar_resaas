// The two-note sound of a call, made by the browser (no audio file). Browsers
// only allow sound after somebody touched the page: enable() from a click.
let context = null

export async function enable() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return false
  context = context || new Audio()
  if (context.state === 'suspended') await context.resume()
  return context.state === 'running'
}

export function play() {
  if (context?.state !== 'running') return false
  ;[[880, 0], [660, 0.35]].forEach(([frequency, delay]) => {
    const at = context.currentTime + delay
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.5, at + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.6)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(at)
    oscillator.stop(at + 0.65)
  })
  return true
}
