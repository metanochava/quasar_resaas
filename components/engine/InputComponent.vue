<template>
  <q-input
    v-bind="{ ...inputAttrs, ...look }"
    v-model="localValue"
    :type="computedType"
    :label="translatedLabel"
    :placeholder="translatedPlaceholder"
    :hint="translatedHint"
    :error="hasError"
    :error-message="firstError"
    :mask="computedMask"
    :rules="computedRules"
    :class="['s-input', attrs.class]"
  >
    <!-- the caller's own slots (append, prepend, before, after, hint, ...) reach
         q-input; the built-in ones below only apply when the caller gives none -->
    <template v-for="name in namedSlots($slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope || {}" />
    </template>

    <template v-if="isPassword && !$slots.append" #append>
      <q-icon
        :name="showPassword ? 'visibility_off' : 'visibility'"
        class="cursor-pointer"
        @click="togglePassword"
      />
    </template>

    <template v-if="type === 'search' && !$slots.prepend" #prepend>
      <q-icon name="search" />
    </template>

    <slot />
  </q-input>
</template>

<script>
import { defineComponent, computed, useAttrs, ref, watch } from "vue"
import { useUserStore } from "../../stores/UserStore"
import { fieldLook } from "../../utils/fieldLook"
import { tdc } from "../../services/translation"

export default defineComponent({
  name: "s-input",
  inheritAttrs: false,

  props: {
    modelValue: [String, Number, null],
    type: {
      type: String,
      default: "text"
    },
    label: String,
    placeholder: String,
    hint: String,
    required: Boolean,
    mask: String,

    // Backend validation error for this field (BaseStore.errors[name],
    // see parseFieldErrors in boot/alerts.js) - a non-empty string both
    // flags the field as errored and supplies the message, matching
    // Quasar's own :error/:error-message convention so a plain
    // `:error="store.errors?.name"` from a caller works on its own.
    error: {
      type: [Boolean, String],
      default: false
    },
    errorMessage: {
      type: String,
      default: ''
    },

    validators: {
      type: Array,
      default: () => []
    }
  },

  emits: ["update:modelValue"],

  setup(props, { emit }) {
    const attrs = useAttrs()
    const User = useUserStore()

    const layout = computed(() => User.ps?.layout || {})

    // field_style / dense from the backend, the bottom line reserved (utils/fieldLook)

    const look = computed(() => fieldLook(attrs, layout.value))
    const localValue = ref(props.modelValue)
    const showPassword = ref(false)

    // --------------------------
    // 🔁 MODEL
    // --------------------------

    watch(
      () => props.modelValue,
      v => {
        localValue.value = v
      }
    )

    watch(localValue, v => {
      emit("update:modelValue", v)
    })

    // --------------------------
    // 🔐 PASSWORD
    // --------------------------

    const isPassword = computed(() => props.type === "password")

    // every named slot the caller gives is passed on to q-input (default stays
    // the plain <slot /> below); read on each render, so it follows the caller
    const namedSlots = (all) => Object.keys(all).filter(name => name !== "default")

    const computedType = computed(() => {
      if (props.type === "password") {
        return showPassword.value ? "text" : "password"
      }
      if (props.type === "phone") return "tel"
      if (props.type === "currency") return "text"
      return props.type || "text"
    })

    const togglePassword = () => {
      showPassword.value = !showPassword.value
    }

    // --------------------------
    // 🎭 MASK
    // --------------------------

    const computedMask = computed(() => {
      if (props.mask) return props.mask
      // phone numbers use s-phone (E.164); a mask here would change the typed number
      if (props.type === "date") return "####-##-##"
      return undefined
    })

    // --------------------------
    // ✅ VALIDATION
    // --------------------------

    const computedRules = computed(() => {
      const rules = []

      if (props.required) {
        rules.push(v => !!v || tdc("Required field"))
      }

      if (props.type === "email") {
        rules.push(v => {
          if (!v) return true
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || tdc("Invalid email")
        })
      }

      if (props.type === "number") {
        rules.push(v => {
          if (v === null || v === undefined || v === "") return true
          return !isNaN(Number(v)) || tdc("Invalid value")
        })
      }

      for (const validator of props.validators) {
        rules.push(validator)
      }

      return rules
    })

    // --------------------------
    // 🌍 TRANSLATIONS
    // --------------------------

    const translatedLabel = computed(() =>
      props.label ? tdc(props.label) : attrs.label ? tdc(attrs.label) : undefined
    )

    const translatedPlaceholder = computed(() =>
      props.placeholder
        ? tdc(props.placeholder)
        : attrs.placeholder
        ? tdc(attrs.placeholder)
        : undefined
    )

    const translatedHint = computed(() =>
      props.hint ? tdc(props.hint) : attrs.hint ? tdc(attrs.hint) : undefined
    )

    // --------------------------
    // ❌ ERRORS
    // --------------------------

    const hasError = computed(() => !!props.error)
    const firstError = computed(() =>
      (typeof props.error === "string" && props.error) || props.errorMessage || ""
    )

    // --------------------------
    // 🎛️ ATTRS
    // --------------------------

    const inputAttrs = computed(() => {
      const { class: klass, ...rest } = attrs
      return rest
    })

    return {
      attrs,
      layout,
      look,
      localValue,
      showPassword,
      isPassword,
      namedSlots,
      computedType,
      computedMask,
      computedRules,
      translatedLabel,
      translatedPlaceholder,
      translatedHint,
      hasError,
      firstError,
      togglePassword,
      inputAttrs
    }
  }
})
</script>

<style scoped>

</style>
