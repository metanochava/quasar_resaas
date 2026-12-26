import { onBeforeUnmount, onMounted, ref } from 'vue'

// Repeats an async read while the component is mounted. The next read is only
// scheduled when the previous one ended (a slow network never piles requests
// up), failures wait longer each time (up to maxDelay), and a hidden tab stops
// asking unless whenHidden (a waiting-room screen has nobody to focus it).
export function usePolling(read, { interval = 5000, maxDelay = 30000, whenHidden = false } = {}) {
  const offline = ref(false)
  let timer = null
  let failures = 0
  let running = false
  let stopped = true

  const hidden = () => !whenHidden && typeof document !== 'undefined' && document.hidden

  function schedule() {
    clearTimeout(timer)
    if (stopped || hidden()) return
    timer = setTimeout(run, Math.min(interval * 2 ** failures, Math.max(interval, maxDelay)))
  }

  async function run() {
    if (running) return
    running = true
    clearTimeout(timer)
    try {
      await read()
      failures = 0
      offline.value = false
    } catch {
      failures += 1
      offline.value = true
    } finally {
      running = false
      schedule()
    }
  }

  const onVisibility = () => { if (!stopped && !hidden()) run() }

  onMounted(() => {
    stopped = false
    document.addEventListener('visibilitychange', onVisibility)
    run()
  })
  onBeforeUnmount(() => {
    stopped = true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onVisibility)
  })

  return { offline, refresh: run }
}
