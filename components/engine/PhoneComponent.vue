<template>
  <div class="s-phone row no-wrap items-start q-col-gutter-x-sm" :class="attrs.class">
    <s-select
      v-model="dial"
      :options="countryOptions"
      emit-value
      map-options
      :label="tdc('Country')"
      :dense="look.dense"
      :outlined="look.outlined"
      :filled="look.filled"
      :standout="look.standout"
      :borderless="look.borderless"
      :disable="disable"
      :style="{ minWidth: '150px', maxWidth: '190px' }"
      class="s-phone__country"
      data-test="phone-country"
    />

    <s-input
      v-model="national"
      type="tel"
      autocomplete="tel-national"
      :label="label ? tdc(label) : tdc('Phone number')"
      :placeholder="placeholder"
      :hint="hint"
      :required="required"
      :disable="disable"
      :dense="look.dense"
      :outlined="look.outlined"
      :filled="look.filled"
      :standout="look.standout"
      :borderless="look.borderless"
      :error="hasError"
      :error-message="firstError"
      :validators="validators"
      class="s-phone__number col"
      data-test="phone-number"
    />
  </div>
</template>

<script>
import { defineComponent, computed, ref, watch, useAttrs } from 'vue'
import { useUserStore } from '../../stores/UserStore'
import { fieldLook } from '../../utils/fieldLook'
import { COUNTRIES, countryLabel } from '../../utils/countries'
import { normalizePhone, isValidE164, splitE164, DEFAULT_DIAL } from '../../utils/phone'
import { tdc } from '../../services/translation'

// Phone number = country (dial code) + national number. The value is the full
// E.164 string ("+258841234567") or '' when empty - the same format the backend
// stores (django_resaas.fields.phone.PhoneNumberField).
export default defineComponent({
  name: 's-phone',
  inheritAttrs: false,

  props: {
    modelValue: { type: String, default: '' },
    label: String,
    placeholder: String,
    hint: String,
    required: Boolean,
    disable: Boolean,
    // dial code used when the value has no country yet: the backend default
    // (PHONE_DEFAULT_COUNTRY_CODE, sent by the schema as props.defaultDial)
    defaultDial: { type: String, default: DEFAULT_DIAL },
    // backend validation message (BaseStore.errors[name]), as in s-input
    // extra rules for the national number (same as s-input validators)
    validators: { type: Array, default: () => [] },
    error: { type: [Boolean, String], default: false },
    errorMessage: { type: String, default: '' }
  },

  emits: ['update:modelValue'],

  setup (props, { emit }) {
    const attrs = useAttrs()
    const User = useUserStore()
    const look = computed(() => fieldLook(attrs, User.ps?.layout || {}))

    const countryOptions = COUNTRIES.map(country => ({ label: countryLabel(country), value: country.dial }))

    const initial = splitE164(props.modelValue || '', props.defaultDial)
    const dial = ref(props.modelValue ? initial.dial : props.defaultDial)
    const national = ref(props.modelValue ? initial.national : '')

    // exactly what the backend stores for the typed text (normalize_phone)
    const fullNumber = computed(() => (national.value ? normalizePhone(national.value, dial.value) : ''))
    const isInvalid = computed(() => !!national.value && !isValidE164(fullNumber.value))

    // a number typed in international form ("+351 912 345 678", "00351...") moves the
    // country selector to its country and keeps only the national digits
    watch(national, value => {
      const text = String(value || '').trim()
      if (!text.startsWith('+') && !text.startsWith('00')) return
      const parts = splitE164(normalizePhone(text, dial.value), props.defaultDial)
      dial.value = parts.dial
      national.value = parts.national
    })

    // emit the full number whenever the country or the digits change
    watch([dial, national], () => {
      emit('update:modelValue', fullNumber.value)
    })

    // an outside change of the value (form reset, loaded record) re-splits it,
    // unless it is what this component is already showing
    watch(() => props.modelValue, value => {
      if ((value || '') === fullNumber.value) return
      const parts = splitE164(value || '', props.defaultDial)
      dial.value = value ? parts.dial : props.defaultDial
      national.value = value ? parts.national : ''
    })

    const hasError = computed(() => !!props.error || isInvalid.value)
    const firstError = computed(() => {
      if (typeof props.error === 'string' && props.error) return props.error
      if (props.errorMessage) return props.errorMessage
      return isInvalid.value ? tdc('Invalid phone number') : ''
    })

    return { attrs, look, countryOptions, dial, national, hasError, firstError, tdc }
  }
})
</script>
