<template>
  <div class="password-strength q-mt-xs" data-test="password-strength">
    <q-linear-progress :value="percent / 100" :color="color" size="6px" rounded class="q-mb-xs" />
    <div class="text-caption" :class="`text-${color}`">
      {{ tdc(level) }}
    </div>
    <ul class="text-caption q-pl-md q-my-xs">
      <li v-for="rule in rules" :key="rule.key" :class="rule.ok ? 'text-positive' : 'text-grey-7'">
        {{ rule.ok ? '✓' : '•' }} {{ tdc(rule.label) }}
      </li>
    </ul>
  </div>
</template>

<script setup>
// The password's strength while it is typed: a bar, the level and the rules
// still missing (the same rules the backend applies). Shown under each new
// password field; the field's :rules keep the form from being submitted until
// every rule is met.
import { computed } from 'vue'
import { tdc } from 'quasar_resaas'
import { passwordStrength, passwordRules } from '../utils/passwordStrength'

const props = defineProps({
  password: { type: String, default: '' },
})

const strength = computed(() => passwordStrength(props.password))
const rules = computed(() => passwordRules(props.password))
const percent = computed(() => (props.password ? strength.value.percent : 0))

const color = computed(() => {
  const score = strength.value.score
  if (!props.password) return 'grey-5'
  if (score <= 1) return 'negative'
  if (score === 2) return 'warning'
  return 'positive'
})

const level = computed(() => (props.password ? strength.value.level : 'Enter a password'))
</script>
