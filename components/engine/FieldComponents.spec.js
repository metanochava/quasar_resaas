import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { createPinia, setActivePinia } from 'pinia'

import InputComponent from './InputComponent.vue'
import JsonComponent from './JsonComponent.vue'
import PercentageComponent from './PercentageComponent.vue'
import MoneyComponent from './MoneyComponent.vue'

const mountWith = (component, props = {}) => mount(component, {
  props,
  global: { plugins: [[Quasar, {}], createPinia()], components: { SInput: InputComponent } },
  attachTo: document.body
})

describe('s-json', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('rejects text that is not JSON and accepts JSON', () => {
    const wrapper = mountWith(JsonComponent, { modelValue: '{}' })
    const [rule] = wrapper.findComponent(InputComponent).props('validators')
    expect(rule('{"a": 1}')).toBe(true)
    expect(rule('')).toBe(true)
    expect(rule('{a: 1')).not.toBe(true)
  })
})

describe('s-percentage', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('shows the % sign and keeps the value within 0 to 100', () => {
    const wrapper = mountWith(PercentageComponent, { modelValue: 15 })
    const input = wrapper.findComponent(InputComponent)
    expect(input.vm.$attrs.suffix).toBe('%')
    const rule = input.props('validators')[0]
    expect(rule(50)).toBe(true)
    expect(rule(0)).toBe(true)
    expect(rule(100)).toBe(true)
    expect(rule(101)).not.toBe(true)
    expect(rule(-1)).not.toBe(true)
  })
})

describe('s-money', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('shows the currency as the prefix of the amount', () => {
    const wrapper = mountWith(MoneyComponent, { modelValue: 1500, currency: 'MZN' })
    expect(wrapper.findComponent(InputComponent).vm.$attrs.prefix).toBe('MZN')
  })
})
