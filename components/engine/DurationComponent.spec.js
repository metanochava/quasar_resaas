import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { createPinia, setActivePinia } from 'pinia'

import InputComponent from './InputComponent.vue'
import DurationComponent from './DurationComponent.vue'

describe('s-duration', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('accepts the formats Django reads and writes', () => {
    const wrapper = mount(DurationComponent, {
      props: { modelValue: '' },
      global: { plugins: [[Quasar, {}], createPinia()], components: { SInput: InputComponent } },
      attachTo: document.body
    })
    const [rule] = wrapper.findComponent(InputComponent).props('validators')
    expect(rule('00:45')).toBe(true)
    expect(rule('00:45:10')).toBe(true)
    expect(rule('1 02:30:00')).toBe(true)
    expect(rule('00:45:10.5')).toBe(true)
    expect(rule('-00:10:00')).toBe(true)
    expect(rule('')).toBe(true)
    expect(rule('45 minutos')).not.toBe(true)
    expect(rule('1:2')).not.toBe(true)
  })
})
