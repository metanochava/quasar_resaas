<template>
  <!-- An image you can zoom and pan like an operating system viewer: the mouse
       wheel zooms at the pointer, drag pans when the image is larger than the
       area, double click toggles fit / 100%, and the toolbar (or + - 0 keys)
       does the same. Zoom never goes past what the picture allows to fit. -->
  <div class="image-zoom" data-test="image-zoom">
    <div class="image-zoom__toolbar row items-center no-wrap q-gutter-x-xs q-px-sm q-py-xs">
      <s-btn dense flat round icon="remove" :disable="!ready || scale <= minScale" data-test="image-zoom-out" @click="zoomBy(1 / STEP)">
        <s-tooltip>{{ tdc('Zoom out') }}</s-tooltip>
      </s-btn>
      <div class="image-zoom__percent text-caption text-center" data-test="image-zoom-percent">{{ percentLabel }}</div>
      <s-btn dense flat round icon="add" :disable="!ready || scale >= MAX_SCALE" data-test="image-zoom-in" @click="zoomBy(STEP)">
        <s-tooltip>{{ tdc('Zoom in') }}</s-tooltip>
      </s-btn>
      <s-btn dense flat round icon="fit_screen" :disable="!ready" data-test="image-zoom-fit" @click="fit">
        <s-tooltip>{{ tdc('Fit to the window') }}</s-tooltip>
      </s-btn>
      <s-btn dense flat round icon="crop_original" :disable="!ready" data-test="image-zoom-actual" @click="actualSize">
        <s-tooltip>{{ tdc('Actual size (100%)') }}</s-tooltip>
      </s-btn>
    </div>

    <div
      ref="area"
      class="image-zoom__area"
      :class="{ 'image-zoom__area--grab': zoomed, 'image-zoom__area--dragging': dragging }"
      tabindex="0"
      data-test="image-zoom-area"
      @wheel.prevent="onWheel"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @dblclick="onDoubleClick"
      @keydown="onKey"
    >
      <img
        v-if="src"
        ref="image"
        :src="src"
        :alt="alt"
        draggable="false"
        class="image-zoom__image"
        :style="imageStyle"
        data-test="image-zoom-image"
        @load="onLoad"
      >
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { tdc } from '../../services/translation'

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
})

// one wheel notch / button press changes the zoom by this factor
const STEP = 1.25
// never more than 8x the picture's real size
const MAX_SCALE = 8

const area = ref(null)
const image = ref(null)

// natural size of the picture, and the area it is shown in
const natural = ref({ w: 0, h: 0 })
const box = ref({ w: 0, h: 0 })
// scale: 1 = 100% (one screen pixel per image pixel)
const scale = ref(1)
// offset of the picture from the centre of the area
const offset = ref({ x: 0, y: 0 })
const dragging = ref(false)
let dragStart = null

const ready = computed(() => natural.value.w > 0 && box.value.w > 0)

// the smallest scale that still fits the whole picture in the area
const fitScale = computed(() => {
  if (!ready.value) return 1
  return Math.min(box.value.w / natural.value.w, box.value.h / natural.value.h, 1)
})
// far enough out to see a large picture from afar, never below 5% of its size
const minScale = computed(() => Math.min(fitScale.value, 0.05))

const zoomed = computed(() => ready.value && (natural.value.w * scale.value > box.value.w || natural.value.h * scale.value > box.value.h))

const percentLabel = computed(() => (ready.value ? `${Math.round(scale.value * 100)}%` : ''))

const imageStyle = computed(() => ({
  width: ready.value ? `${natural.value.w * scale.value}px` : 'auto',
  height: ready.value ? `${natural.value.h * scale.value}px` : 'auto',
  transform: `translate(calc(-50% + ${offset.value.x}px), calc(-50% + ${offset.value.y}px))`,
}))

function measure () {
  if (!area.value) return
  box.value = { w: area.value.clientWidth, h: area.value.clientHeight }
}

function onLoad () {
  natural.value = { w: image.value.naturalWidth, h: image.value.naturalHeight }
  measure()
  fit()
}

function fit () {
  scale.value = fitScale.value
  offset.value = { x: 0, y: 0 }
}

function actualSize () {
  scale.value = Math.min(1, MAX_SCALE)
  offset.value = { x: 0, y: 0 }
}

// zoom keeping the point (cx, cy), measured from the area's centre, in place
function zoomAt (factor, cx = 0, cy = 0) {
  if (!ready.value) return
  const next = Math.min(MAX_SCALE, Math.max(minScale.value, scale.value * factor))
  const ratio = next / scale.value
  if (ratio === 1) return
  offset.value = {
    x: cx - (cx - offset.value.x) * ratio,
    y: cy - (cy - offset.value.y) * ratio,
  }
  scale.value = next
}

function zoomBy (factor) {
  zoomAt(factor)
}

function pointerFromCentre (event) {
  const rect = area.value.getBoundingClientRect()
  return {
    x: event.clientX - rect.left - rect.width / 2,
    y: event.clientY - rect.top - rect.height / 2,
  }
}

function onWheel (event) {
  if (!ready.value) return
  const p = pointerFromCentre(event)
  zoomAt(event.deltaY < 0 ? STEP : 1 / STEP, p.x, p.y)
}

function onPointerDown (event) {
  if (!zoomed.value || event.button !== 0) return
  dragging.value = true
  dragStart = { x: event.clientX, y: event.clientY, ox: offset.value.x, oy: offset.value.y }
  area.value.setPointerCapture(event.pointerId)
}

function onPointerMove (event) {
  if (!dragging.value || !dragStart) return
  offset.value = {
    x: dragStart.ox + (event.clientX - dragStart.x),
    y: dragStart.oy + (event.clientY - dragStart.y),
  }
}

function onPointerUp (event) {
  if (!dragging.value) return
  dragging.value = false
  dragStart = null
  if (area.value.hasPointerCapture(event.pointerId)) area.value.releasePointerCapture(event.pointerId)
}

// double click: fit when zoomed in, otherwise 100% at the pointer
function onDoubleClick (event) {
  if (!ready.value) return
  if (scale.value > fitScale.value * 1.01) return fit()
  const p = pointerFromCentre(event)
  zoomAt(1 / scale.value, p.x, p.y)
}

function onKey (event) {
  if (event.key === '+' || event.key === '=') zoomBy(STEP)
  else if (event.key === '-') zoomBy(1 / STEP)
  else if (event.key === '0') fit()
  else return
  event.preventDefault()
}

let observer = null
onMounted(() => {
  if (typeof ResizeObserver !== 'undefined' && area.value) {
    observer = new ResizeObserver(() => { measure() })
    observer.observe(area.value)
  }
})
onBeforeUnmount(() => { observer?.disconnect() })

// a new picture starts fitted to the window
watch(() => props.src, async () => {
  natural.value = { w: 0, h: 0 }
  offset.value = { x: 0, y: 0 }
  scale.value = 1
  await nextTick()
  measure()
})
</script>

<style scoped>
.image-zoom {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
}
.image-zoom__toolbar {
  flex: 0 0 auto;
  border-bottom: 1px solid rgba(0, 0, 0, 0.12);
  background: #fff;
}
.body--dark .image-zoom__toolbar {
  background: #1e1e1e;
  border-bottom-color: rgba(255, 255, 255, 0.12);
}
.image-zoom__percent {
  min-width: 56px;
}
.image-zoom__area {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  background: #f4f6f8;
  display: flex;
  align-items: center;
  justify-content: center;
  outline: none;
  touch-action: none;
  user-select: none;
}
.body--dark .image-zoom__area {
  background: #1b1b1b;
}
.image-zoom__area--grab {
  cursor: grab;
}
.image-zoom__area--dragging {
  cursor: grabbing;
}
.image-zoom__image {
  position: absolute;
  left: 50%;
  top: 50%;
  max-width: none;
  max-height: none;
  will-change: transform;
}
</style>
