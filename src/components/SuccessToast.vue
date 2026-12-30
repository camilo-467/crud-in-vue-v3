<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Texto del aviso; null lo oculta. */
    message: string | null
    /** Milisegundos antes de ocultarse solo. */
    duration?: number
  }>(),
  { duration: 6000 },
)

const emit = defineEmits<{
  close: []
}>()

let timer: ReturnType<typeof setTimeout> | undefined

function stopTimer(): void {
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
}

function startTimer(): void {
  stopTimer()
  if (props.message) timer = setTimeout(() => emit('close'), props.duration)
}

// Cada mensaje nuevo reinicia la cuenta atrás.
watch(() => props.message, startTimer, { immediate: true })
onBeforeUnmount(stopTimer)
</script>

<template>
  <!--
    La región role="status" existe siempre para que los lectores de pantalla anuncien el texto
    cuando aparece. Se pausa al pasar el mouse o enfocar el aviso, para dar tiempo a leerlo
    (WCAG 2.2.1).
  -->
  <div class="toast-region" role="status" aria-live="polite">
    <div
      v-if="message"
      class="toast"
      @mouseenter="stopTimer"
      @mouseleave="startTimer"
      @focusin="stopTimer"
      @focusout="startTimer"
    >
      <svg
        class="toast-icon"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="11" fill="currentColor" />
        <path
          d="M7 12.5l3.2 3.2L17 9"
          fill="none"
          stroke="var(--on-success)"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <p class="toast-message">{{ message }}</p>
      <button type="button" class="toast-close" aria-label="Cerrar aviso" @click="emit('close')">
        <span aria-hidden="true">×</span>
      </button>
    </div>
  </div>
</template>
