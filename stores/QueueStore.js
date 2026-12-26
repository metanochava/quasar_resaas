import { defineStore } from 'pinia'

import { HTTPAuth, HTTPClient, url } from '../services/api'

const BASE = 'queues'
const link = (path, params) => url({ type: 'u', url: `${BASE}/${path}`, params })
const rowsOf = (data) => (Array.isArray(data) ? data : data?.results || [])

// Queues are a workflow, not a CRUD (django_resaas.queues): the setup tables
// use AutoCrud; this store holds what the attendant is doing and the actions.
export const useQueueStore = defineStore('queue', {
  state: () => ({
    queues: [],
    counters: [],
    displays: [],
    waiting: [],
    aside: [],
    current: null,
  }),

  actions: {
    async loadSetup() {
      const params = { state: 'Active', page_size: 100 }
      const [queues, counters] = await Promise.all([
        HTTPAuth.get(link('queues/', params)),
        HTTPAuth.get(link('counters/', params)),
      ])
      this.queues = rowsOf(queues.data)
      this.counters = rowsOf(counters.data)
    },

    async loadDisplays() {
      const { data } = await HTTPAuth.get(link('displays/', { state: 'Active', page_size: 100 }))
      this.displays = rowsOf(data)
    },

    async loadWaiting(queue, options = {}) {
      const { data } = await HTTPAuth.get(link('tickets/waiting/', { queue }), options)
      this.waiting = rowsOf(data)
    },

    // out of the calling order: paused, absent, or issued and not arrived yet
    async loadAside(queue, options = {}) {
      const { data } = await HTTPAuth.get(link('tickets/aside/', { queue }), options)
      this.aside = rowsOf(data)
    },

    // what this counter is serving (a page reload must not lose it)
    async loadCurrent(counter, options = {}) {
      const answers = await Promise.all(['called', 'in_service'].map((status) =>
        HTTPAuth.get(link('tickets/', { counter, status, page_size: 1 }), options)))
      this.current = answers.flatMap(({ data }) => rowsOf(data))[0] || null
    },

    async issue(payload) {
      const { data } = await HTTPAuth.post(link('tickets/'), payload)
      return data
    },

    // a module's own endpoint that issues the ticket of one of its records
    async issueAt(endpoint) {
      const { data } = await HTTPAuth.post(url({ type: 'u', url: endpoint }), {})
      return data
    },

    async qr(id) {
      const { data } = await HTTPAuth.get(link(`tickets/${id}/qr/`))
      return data
    },

    async callNext(queue, counter) {
      const { data } = await HTTPAuth.post(link('tickets/call_next/'), { queue, counter })
      this.current = data
      return data
    },

    async act(id, action, payload = {}) {
      const { data } = await HTTPAuth.post(link(`tickets/${id}/${action}/`), payload)
      return data
    },

    async statistics(params) {
      const { data } = await HTTPAuth.get(link('tickets/statistics/', params))
      return data
    },

    // public: no session, the token is the only key
    async publicTicket(token) {
      const { data } = await HTTPClient.get(link(`public_tickets/${token}/`), { silent: true })
      return data
    },

    async publicDisplay(token) {
      const { data } = await HTTPClient.get(link(`public_displays/${token}/`), { silent: true })
      return data
    },
  },
})
