<template>
  <!-- one input group: the country (flag + dial code) sits inside the field, before the number -->
  <s-input
    v-model="national"
    type="tel"
    autocomplete="tel-national"
    :class="[attrs.class, 's-phone']"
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
    data-test="phone-number"
  >
    <template #prepend>
      <!-- the flag and the code: a button; a click opens the list of countries -->
      <q-btn
        flat dense no-caps
        :disable="disable"
        class="s-phone__country"
        data-test="phone-country"
        :label="selectedDialLabel"
      >
        <q-tooltip>{{ tdc('Choose the country') }}</q-tooltip>
        <q-menu anchor="bottom left" self="top left" style="width: 300px">
          <q-input
            v-model="search"
            dense outlined clearable
            :placeholder="tdc('Search')"
            class="q-ma-sm"
            data-test="phone-country-search"
          />
          <q-list dense style="max-height: 320px" class="scroll">
            <q-item
              v-for="country in filteredCountries"
              :key="country.dial + country.iso2"
              v-close-popup
              clickable
              :active="country.dial === dial"
              data-test="phone-country-option"
              @click="dial = country.dial"
            >
              <q-item-section avatar class="phone-country-flag">{{ country.flag }}</q-item-section>
              <q-item-section>{{ country.name }}</q-item-section>
              <q-item-section side>+{{ country.dial }}</q-item-section>
            </q-item>
            <q-item v-if="!filteredCountries.length">
              <q-item-section class="text-grey-7">{{ tdc('No results') }}</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </template>
  </s-input>
</template>

<script>
import { defineComponent, computed, ref, watch, useAttrs } from 'vue'
import { useUserStore } from '../../stores/UserStore'
import { fieldLook } from '../../utils/fieldLook'
import { COUNTRIES, isoToFlag } from '../../utils/countries'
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

    // the closed selector shows only the flag and the code; the list keeps the country names
    // the list of countries in the menu: name or dial code matching the search text
    const search = ref('')
    const filteredCountries = computed(() => {
      const text = String(search.value || '').trim().toLowerCase().replace(/^\+/, '')
      return COUNTRIES
        .map(country => ({ ...country, flag: isoToFlag(country.iso2) }))
        .filter(country => !text || country.name.toLowerCase().includes(text) || country.dial.startsWith(text))
    })

    const selectedDialLabel = computed(() => {
      const country = COUNTRIES.find(item => item.dial === dial.value)
      return country ? `${isoToFlag(country.iso2)} +${country.dial}` : `+${dial.value}`
    })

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

    return { attrs, look, search, filteredCountries, selectedDialLabel, dial, national, hasError, firstError, tdc }
  }
})
</script>
