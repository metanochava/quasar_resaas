<template>
  <q-input
    v-bind="{ ...inputAttrs, ...look }"
    v-model="localValue"
    :label="translatedLabel"
    :placeholder="translatedPlaceholder"
    :hint="translatedHint"
    :error="hasError"
    :error-message="firstError"
    :rules="computedRules"
    :class="['s-time', attrs.class]"
    readonly
  >
    <template #append>
      <q-icon
        name="schedule"
        class="cursor-pointer"
      >
        <q-popup-proxy
          cover
          transition-show="scale"
          transition-hide="scale"
        >
          <q-time
            v-model="localValue"
            format24h
          >
            <div class="row items-center justify-end q-pa-sm">
              <s-btn
                v-close-popup
                :label="tdc('OK')"
                color="primary"
                flat
              />
            </div>
          </q-time>
        </q-popup-proxy>
      </q-icon>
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
  name: "s-time",
  inheritAttrs: false,

  props: {
    modelValue: {
      type: String,
      default: null
    },

    label: String,

    placeholder: String,

    hint: String,

    required: Boolean,

    // Backend validation error for this field (BaseStore.errors[name],
    // see parseFieldErrors in boot/alerts.js) - matches Quasar's own
    // :error/:error-message convention.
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

    watch(
      () => props.modelValue,
      v => {
        localValue.value = v
      }
    )

    watch(localValue, v => {
      emit("update:modelValue", v)
    })

    const computedRules = computed(() => {
      const rules = []

      if (props.required) {
        rules.push(v => !!v || tdc("Required field"))
      }

      for (const validator of props.validators) {
        rules.push(validator)
      }

      return rules
    })

    const translatedLabel = computed(() =>
      props.label
        ? tdc(props.label)
        : attrs.label
        ? tdc(attrs.label)
        : undefined
    )

    const translatedPlaceholder = computed(() =>
      props.placeholder
        ? tdc(props.placeholder)
        : attrs.placeholder
        ? tdc(attrs.placeholder)
        : undefined
    )

    const translatedHint = computed(() =>
      props.hint
        ? tdc(props.hint)
        : attrs.hint
        ? tdc(attrs.hint)
        : undefined
    )

    const hasError = computed(() => !!props.error)
    const firstError = computed(() =>
      (typeof props.error === "string" && props.error) || props.errorMessage || ""
    )

    const inputAttrs = computed(() => {
      const { class: klass, ...rest } = attrs
      return rest
    })

    return {
      attrs,
      layout,
      look,
      localValue,
      computedRules,
      translatedLabel,
      translatedPlaceholder,
      translatedHint,
      hasError,
      firstError,
      inputAttrs
    }
  }
})
</script>

<style scoped>
.s-time {
  width: 100%;
}
</style>