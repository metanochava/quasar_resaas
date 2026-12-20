import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { Quasar } from 'quasar'
import { createPinia, setActivePinia } from 'pinia'

import PhoneComponent from './PhoneComponent.vue'

const mountPhone = (props = {}) => mount(PhoneComponent, {
  props,
  global: { plugins: [[Quasar, {}], createPinia()] },
  attachTo: document.body
})

describe('s-phone', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('starts from the default country with an empty number', () => {
    const wrapper = mountPhone({ modelValue: '' })
    expect(wrapper.vm.dial).toBe('258')
    expect(wrapper.vm.national).toBe('')
  })

  it('splits an existing E.164 value into country and national number', () => {
    const wrapper = mountPhone({ modelValue: '+351912345678' })
    expect(wrapper.vm.dial).toBe('351')
    expect(wrapper.vm.national).toBe('912345678')
  })

  it('emits the full E.164 number when the national number is typed', async () => {
    const wrapper = mountPhone({ modelValue: '' })
    wrapper.vm.national = '84 123 4567'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['+258841234567'])
  })

  it('drops the national trunk zero before composing the number', async () => {
    const wrapper = mountPhone({ modelValue: '' })
    wrapper.vm.national = '084 123 4567'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['+258841234567'])
  })

  it('moves the country to a number typed in international form', async () => {
    const wrapper = mountPhone({ modelValue: '' })
    wrapper.vm.national = '+351 912 345 678'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.dial).toBe('351')
    expect(wrapper.vm.national).toBe('912345678')
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['+351912345678'])
  })

  it('takes the country from a 00 prefix as well', async () => {
    const wrapper = mountPhone({ modelValue: '' })
    wrapper.vm.national = '00351912345678'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['+351912345678'])
  })

  it('emits an empty string when the number is cleared', async () => {
    const wrapper = mountPhone({ modelValue: '+258841234567' })
    wrapper.vm.national = ''
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([''])
  })

  it('re-splits when the parent sets a different value', async () => {
    const wrapper = mountPhone({ modelValue: '+258841234567' })
    await wrapper.setProps({ modelValue: '+12025550100' })
    expect(wrapper.vm.dial).toBe('1')
    expect(wrapper.vm.national).toBe('2025550100')
  })

  it('flags an incomplete number as invalid', async () => {
    const wrapper = mountPhone({ modelValue: '' })
    wrapper.vm.national = '84'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.hasError).toBe(true)
    expect(wrapper.vm.firstError).toBeTruthy()
  })
})
