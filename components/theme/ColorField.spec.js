import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { createPinia, setActivePinia } from 'pinia'

import ColorField from './ColorField.vue'
import InputComponent from '../engine/InputComponent.vue'

const mountColor = (props = {}, attrs = {}) => mount(ColorField, {
  props,
  attrs,
  global: { plugins: [[Quasar, {}], createPinia()], components: { SInput: InputComponent } },
  attachTo: document.body
})

describe('s-color-field', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('passes the field error to its text box, as the automatic forms do', () => {
    const wrapper = mountColor({ modelValue: '#123456', label: 'Cor' }, { error: 'Invalid colour', 'error-message': 'Invalid colour' })
    const input = wrapper.findComponent(InputComponent)
    expect(input.props('error')).toBe('Invalid colour')
  })

  it('emits the typed or picked value', async () => {
    const wrapper = mountColor({ modelValue: '' })
    wrapper.findComponent(InputComponent).vm.$emit('update:modelValue', '#ff0000')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['#ff0000'])
  })
})
