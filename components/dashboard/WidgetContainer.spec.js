import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { createPinia, setActivePinia } from 'pinia'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
const resolve = vi.fn()
vi.mock('../../services/dashboardActions', () => ({ resolveDashboardAction: (...args) => resolve(...args) }))

import WidgetContainer from './WidgetContainer.vue'
import { useDashboardStore } from '../../stores/DashboardStore'

// a plain button standing in for s-btn: same click / dblclick events
const stubs = {
  's-btn': { inheritAttrs: false, template: '<button :data-test="$attrs[\'data-test\']" @click="$attrs.onClick" @dblclick="$attrs.onDblclick"><slot /></button>' },
  's-tooltip': true,
  's-card': { template: '<div><slot /></div>' },
}

const list = { name: 'patients', type: 'route', route: { name: 'list_paciente' } }
const dialog = { name: 'patients_dialog', type: 'dialog', dialog: 'saude.patient_list' }

function mountWith (action) {
  return mount(WidgetContainer, {
    props: { widget: { name: 'w', type: 'stat', label: 'Queue', actions: [action] } },
    global: { plugins: [[Quasar, {}]], stubs },
  })
}

beforeEach(() => { setActivePinia(createPinia()); resolve.mockClear(); vi.useFakeTimers() })
afterEach(() => vi.useRealTimers())

const ran = () => resolve.mock.calls.map(([action]) => action.name)

describe('WidgetContainer - header action with dblclick_action', () => {
  it('one click runs the action (after the double-click window)', async () => {
    const w = mountWith({ ...list, dblclick_action: dialog })

    await w.find('[data-test="widget-action-patients"]').trigger('click')
    expect(ran()).toEqual([])
    vi.advanceTimersByTime(300)

    expect(ran()).toEqual(['patients'])
  })

  it('a double click runs only the dblclick_action', async () => {
    const w = mountWith({ ...list, dblclick_action: dialog })
    const button = w.find('[data-test="widget-action-patients"]')

    await button.trigger('click')
    await button.trigger('click')
    await button.trigger('dblclick')
    vi.advanceTimersByTime(300)

    expect(ran()).toEqual(['patients_dialog'])
  })

  it('an action without dblclick_action runs at once, and a double click does nothing more', async () => {
    const w = mountWith(list)
    const button = w.find('[data-test="widget-action-patients"]')

    await button.trigger('click')
    expect(ran()).toEqual(['patients'])
    await button.trigger('dblclick')
    vi.advanceTimersByTime(300)

    expect(ran()).toEqual(['patients'])
  })
})

describe('WidgetContainer - tabs sharing one card', () => {
  const queue = { name: 'treatment', type: 'stat', label: 'Reception Queue', tab_label: 'Treatment Queue', actions: [list] }
  const exams = { name: 'exams', type: 'stat', label: 'Exam Queue', tab_label: 'Exams', tab_of: 'treatment', actions: [] }
  const pharmacy = { name: 'pharmacy', type: 'stat', label: 'Pharmacy Queue', tab_label: 'Pharmacy', tab_of: 'treatment', actions: [] }

  const mountTabs = (tabs) => mount(WidgetContainer, {
    props: { widget: tabs[0], tabs },
    global: { plugins: [[Quasar, {}]], stubs },
  })
  const names = (w) => w.findAll('[data-test^="widget-tab-"]').map((t) => t.attributes('data-test').replace('widget-tab-', ''))

  it('opens on the host widget and switches the actions with the tab', async () => {
    const w = mountTabs([queue, exams])
    expect(names(w)).toEqual(['treatment', 'exams'])
    expect(w.find('[data-test="widget-action-patients"]').exists()).toBe(true)

    await w.find('[data-test="widget-tab-exams"]').trigger('click')

    expect(w.find('[data-test="widget-action-patients"]').exists()).toBe(false)
    expect(w.text()).toContain('Reception Queue')
  })

  it('leaves out a tab whose data is hidden, and shows how many wait in the others', async () => {
    const w = mountTabs([queue, exams, pharmacy])
    useDashboardStore().widgets = {
      pharmacy: { data: { hidden: true, rows: [] } },
      exams: { data: { rows: [], pagination: { count: 3 } } },
    }
    await w.vm.$nextTick()

    expect(names(w)).toEqual(['treatment', 'exams'])
    expect(w.find('[data-test="widget-tab-exams"]').text()).toContain('3')
  })

  it('a widget alone has no tabs', () => {
    expect(names(mountTabs([queue]))).toEqual([])
  })
})
