import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', () => ({ useRoute: () => ({ params: { token: 'tok' } }), useRouter: () => ({}) }))
vi.mock('../../services/translation', () => ({ tdc: (t) => t }))
vi.mock('../../services/dialog', () => ({ sDialog: vi.fn() }))
vi.mock('../../services/api', () => ({
  HTTPAuth: { get: vi.fn(), post: vi.fn() }, HTTPClient: { get: vi.fn() }, url: ({ url }) => url,
}))
vi.mock('../../stores/UserStore', () => ({ useUserStore: () => ({ data: { id: 'u1' }, can: (p) => !denied.has(p) }) }))
vi.mock('./chime', () => ({ enable: vi.fn(async () => true), play: vi.fn() }))

import { HTTPAuth, HTTPClient } from '../../services/api'
import { setUserPreference } from '../../base/persistence'
import { sDialog } from '../../services/dialog'
import { play } from './chime'
import { duration } from './format'
import QueueAttendancePage from './QueueAttendancePage.vue'
import QueueCallDialog from './QueueCallDialog.vue'
import QueueDisplayPage from './QueueDisplayPage.vue'
import QueueIssuePage from './QueueIssuePage.vue'
import QueueTicketDialog from './QueueTicketDialog.vue'
import QueueTicketPage from './QueueTicketPage.vue'

const denied = new Set()
const slot = { template: '<div><slot /><slot name="footer" /></div>' }
const stubs = {
  'q-page': slot, 'q-layout': slot, 'q-page-container': slot, 's-card': slot, 's-page-title': true, 's-toggle': true,
  's-select': true, 's-person-search': true, 'q-dialog': slot, 's-modal-card': slot,
  's-btn': { props: ['label', 'disable', 'loading'], emits: ['click'], template: '<button :disabled="disable" @click="$emit(\'click\')">{{ label }}<slot /></button>' },
}
let wrapper
const show = async (component) => {
  wrapper = mount(component, { global: { plugins: [Quasar], stubs } })
  await flushPromises()
  return wrapper
}
const at = (name) => wrapper.find(`[data-test="${name}"]`)
const choice = (value) => ({ id: value, value, label: value })

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
  denied.clear()
  ;[HTTPAuth.get, HTTPAuth.post, HTTPClient.get, play, sDialog].forEach((mock) => mock.mockReset())
})
afterEach(() => { wrapper?.unmount(); vi.useRealTimers() })

describe('waiting-room screen', () => {
  const answer = (...calls) => ({ data: { sound: true, calls } })
  const call = (number, times = 1) => ({ number, counter: 'Counter 1', called_at: 'x', call_count: times })

  it('sounds for a new call and for a recall, never for what was already on', async () => {
    HTTPClient.get.mockResolvedValue(answer(call('A001')))
    await show(QueueDisplayPage)
    expect(at('display-call').text()).toContain('A001')
    await vi.advanceTimersByTimeAsync(3000)
    expect(play).toHaveBeenCalledTimes(0)

    HTTPClient.get.mockResolvedValue(answer(call('A002'), call('A001')))
    await vi.advanceTimersByTimeAsync(3000)
    expect(play).toHaveBeenCalledTimes(1)

    HTTPClient.get.mockResolvedValue(answer(call('A002', 2), call('A001')))
    await vi.advanceTimersByTimeAsync(3000)
    expect(play).toHaveBeenCalledTimes(2)
  })

  it('stays silent when its sound is off', async () => {
    HTTPClient.get.mockResolvedValue({ data: { sound: false, calls: [] } })
    await show(QueueDisplayPage)
    HTTPClient.get.mockResolvedValue({ data: { sound: false, calls: [call('A001')] } })
    await vi.advanceTimersByTimeAsync(3000)
    expect(at('display-call').exists()).toBe(true)
    expect(play).not.toHaveBeenCalled()
    expect(at('display-sound').exists()).toBe(false)
  })

  it('keeps the last calls and says so without connection, and recovers', async () => {
    HTTPClient.get.mockResolvedValue(answer(call('A001')))
    await show(QueueDisplayPage)
    HTTPClient.get.mockRejectedValue(new Error('network'))
    await vi.advanceTimersByTimeAsync(3000)
    expect(at('display-offline').exists()).toBe(true)
    expect(at('display-call').exists()).toBe(true)
    HTTPClient.get.mockResolvedValue(answer(call('A001')))
    await vi.advanceTimersByTimeAsync(6000)
    expect(at('display-offline').exists()).toBe(false)
  })

  it('stops asking when it is closed', async () => {
    HTTPClient.get.mockResolvedValue(answer())
    await show(QueueDisplayPage)
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(60000)
    expect(HTTPClient.get).toHaveBeenCalledTimes(1)
  })
})

describe('a ticket followed by its QR code', () => {
  it('shows the place, then the counter', async () => {
    const data = { number: 'A002', status: 'waiting', checked_in: true, people_ahead: 1, counter: null, branch: 'Main' }
    HTTPClient.get.mockResolvedValue({ data })
    await show(QueueTicketPage)
    expect(at('ticket-ahead').text()).toContain('1')
    HTTPClient.get.mockResolvedValue({ data: { ...data, status: 'called', people_ahead: null, counter: 'Counter 1' } })
    await vi.advanceTimersByTimeAsync(8000)
    expect(at('ticket-status').text()).toBe('It is your turn')
    expect(at('ticket-counter').text()).toBe('Counter 1')
    expect(at('ticket-ahead').exists()).toBe(false)
  })

  it('an unknown ticket says so', async () => {
    HTTPClient.get.mockRejectedValue({ response: { status: 404 } })
    await show(QueueTicketPage)
    expect(at('ticket-missing').exists()).toBe(true)
  })
})

describe('issuing', () => {
  // braces: a mock returned by beforeEach would be run as the teardown
  beforeEach(() => {
    HTTPAuth.get.mockImplementation(async (url) => ({
      data: url.includes('/qr/') ? { url: 'u', image: 'data:,' } : { results: url.includes('queues/queues') ? [{ id: 'q1', name: 'Reception' }] : [] },
    }))
  })

  it('retries after a failure with the same key, so only one ticket exists', async () => {
    await show(QueueIssuePage)
    HTTPAuth.post.mockRejectedValueOnce(new Error('network'))
    await at('issue-queue').trigger('click')
    await flushPromises()
    HTTPAuth.post.mockResolvedValue({ data: { id: 't1', number: 'A001' } })
    await at('issue-queue').trigger('click')
    await flushPromises()
    await at('issue-queue').trigger('click')
    await flushPromises()
    const [first, second, third] = HTTPAuth.post.mock.calls.map(([, payload]) => payload.request_key)
    expect(first).toBe(second)
    expect(third).not.toBe(first)
    expect(at('issued-ticket').text()).toContain('A001')
  })
})

describe('attendance', () => {
  const ticket = (over) => ({ id: 't1', number: 'T001', status: choice('waiting'), clinical_level: null, checked_in_at: new Date().toISOString(), ...over })
  let lists

  beforeEach(() => {
    setUserPreference('u1', 'queue', 'q1')
    setUserPreference('u1', 'queue_counter', 'c1')
    lists = { waiting: [ticket()], aside: [], called: [] }
    HTTPAuth.get.mockImplementation(async (url) => {
      if (url.endsWith('queues/queues/')) return { data: { results: [{ id: 'q1', name: 'Treatment', kind: choice('clinical') }] } }
      if (url.endsWith('counters/')) return { data: { results: [{ id: 'c1', name: 'Counter 1' }] } }
      if (url.endsWith('waiting/')) return { data: lists.waiting }
      if (url.endsWith('aside/')) return { data: lists.aside }
      return { data: { results: lists.called } }
    })
  })

  it('calls the next one to the remembered counter and offers its actions', async () => {
    await show(QueueAttendancePage)
    HTTPAuth.post.mockImplementation(async () => { lists.called = [ticket({ status: choice('called') })]; return { data: lists.called[0] } })
    await at('call-next').trigger('click')
    await flushPromises()
    expect(HTTPAuth.post).toHaveBeenCalledWith('queues/tickets/call_next/', { queue: 'q1', counter: 'c1' })
    expect(at('current-number').text()).toBe('T001')
    for (const name of ['start', 'recall', 'no_show', 'requeue', 'cancel']) expect(at(`act-${name}`).exists(), name).toBe(true)
    expect(at('act-complete').exists()).toBe(false)
  })

  it('shows only what the profile may do', async () => {
    ;['call_queueticket', 'classify_queueticket'].forEach((p) => denied.add(p))
    await show(QueueAttendancePage)
    for (const name of ['call-next', 'call-one', 'classify']) expect(at(name).exists(), name).toBe(false)
  })

  it('classifies with one of the five levels', async () => {
    HTTPAuth.post.mockResolvedValue({ data: {} })
    sDialog.mockImplementation(({ options }) => ({ onOk: (done) => { expect(options.items).toHaveLength(5); done(2) } }))
    await show(QueueAttendancePage)
    await at('classify').trigger('click')
    await flushPromises()
    expect(HTTPAuth.post).toHaveBeenCalledWith('queues/tickets/t1/classify/', { level: 2 })
  })

  it('a paused ticket can be resumed', async () => {
    lists.aside = [ticket({ status: choice('paused') })]
    HTTPAuth.post.mockResolvedValue({ data: {} })
    await show(QueueAttendancePage)
    await at('aside-action').trigger('click')
    await flushPromises()
    expect(HTTPAuth.post).toHaveBeenCalledWith('queues/tickets/t1/resume/', {})
  })
})

it('durations', () => {
  expect([null, 0, 90, 3900].map(duration)).toEqual(['–', '0 min', '2 min', '1 h 05 min'])
})

describe('tickets on the rows of a dashboard', () => {
  const action = { request: { endpoint: 'health/receptionqueues/tickets/exams/{id}/' } }
  const open = async (component, context) => {
    wrapper = mount(component, { props: { modelValue: true, context, action }, global: { plugins: [Quasar], stubs } })
    await flushPromises()
  }

  it('issues the ticket of the row once and reloads the dashboard when closed', async () => {
    HTTPAuth.post.mockResolvedValue({ data: { id: 't1', number: 'E001' } })
    HTTPAuth.get.mockResolvedValue({ data: { url: null, image: null } })
    await open(QueueTicketDialog, { id: 'r1' })

    expect(HTTPAuth.post).toHaveBeenCalledTimes(1)
    expect(HTTPAuth.post.mock.calls[0][0]).toBe('health/receptionqueues/tickets/exams/r1/')
    expect(at('issued-ticket').text()).toContain('E001')
    wrapper.vm.$.setupState.close()
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })

  it('only shows a ticket that exists, and closes when it could not be issued', async () => {
    HTTPAuth.get.mockRejectedValue(new Error('no code'))
    await open(QueueTicketDialog, { id: 'r1', ticket_id: 't1', ticket: 'E001' })
    expect(HTTPAuth.post).not.toHaveBeenCalled()
    expect(at('issued-ticket').text()).toContain('E001')
    wrapper.unmount()

    HTTPAuth.post.mockRejectedValue(new Error('409'))
    await open(QueueTicketDialog, { id: 'r1' })
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
    expect(wrapper.emitted('saved')).toBeUndefined()
  })

  it('calls the ticket to the counter used last', async () => {
    setUserPreference('u1', 'queue_counter', 'c1')
    HTTPAuth.get.mockResolvedValue({ data: [{ id: 'c1', name: 'Counter 1' }] })
    HTTPAuth.post.mockResolvedValue({ data: { id: 't1' } })
    await open(QueueCallDialog, { ticket_id: 't1', ticket: 'E001' })
    await at('call-confirm').trigger('click')
    await flushPromises()

    expect(HTTPAuth.post).toHaveBeenCalledWith('queues/tickets/t1/call/', { counter: 'c1' })
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })
})
