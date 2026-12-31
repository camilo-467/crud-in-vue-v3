<script setup lang="ts">
import { nextTick, onBeforeUnmount, useId, useTemplateRef, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    /** Selector del contenedor de la app que se vuelve inerte mientras el diálogo está abierto. */
    inertTarget?: string
  }>(),
  {
    confirmLabel: 'Eliminar',
    cancelLabel: 'Cancelar',
    inertTarget: '#app',
  },
)

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

const titleId = useId()
const messageId = useId()
const dialogRef = useTemplateRef<HTMLDivElement>('dialog')
const cancelRef = useTemplateRef<HTMLButtonElement>('cancelButton')

// Elemento que tenía el foco antes de abrir, para devolvérselo al cerrar (WCAG 2.4.3).
let previouslyFocused: HTMLElement | null = null

function setBackgroundInert(inert: boolean): void {
  const background = document.querySelector<HTMLElement>(props.inertTarget)
  if (!background) return
  // inert impide enfocar o pulsar lo que hay detrás del diálogo.
  background.inert = inert
  if (inert) background.setAttribute('aria-hidden', 'true')
  else background.removeAttribute('aria-hidden')
}

function focusableElements(): HTMLElement[] {
  if (!dialogRef.value) return []
  return Array.from(
    dialogRef.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
}

/** Mantiene el foco dentro del diálogo con Tab y Shift+Tab, y cierra con Escape. */
function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('cancel')
    return
  }
  if (event.key !== 'Tab') return

  const items = focusableElements()
  const first = items[0]
  const last = items[items.length - 1]
  if (!first || !last) return

  const active = document.activeElement
  if (event.shiftKey && (active === first || !dialogRef.value?.contains(active))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || !dialogRef.value?.contains(active))) {
    event.preventDefault()
    first.focus()
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      previouslyFocused =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      setBackgroundInert(true)
      await nextTick()
      // El foco empieza en "Cancelar": la opción segura en una acción destructiva.
      cancelRef.value?.focus()
    } else {
      setBackgroundInert(false)
      // Si el elemento ya no existe (por ejemplo, la tarjeta eliminada), el padre decide el foco.
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
      previouslyFocused = null
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (props.open) setBackgroundInert(false)
})
</script>

<template>
  <Teleport to="body">
    <!-- "modal" anima el fondo y el panel al abrir y al cerrar. -->
    <Transition name="modal">
      <div v-if="open" class="dialog-backdrop" @click.self="emit('cancel')">
        <div
          ref="dialog"
          class="dialog"
          role="alertdialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="messageId"
          @keydown="onKeydown"
        >
          <h2 :id="titleId" class="dialog-title">{{ title }}</h2>
          <p :id="messageId" class="dialog-message">{{ message }}</p>
          <div class="dialog-actions">
            <button ref="cancelButton" type="button" class="button" @click="emit('cancel')">
              {{ cancelLabel }}
            </button>
            <button type="button" class="button button-danger" @click="emit('confirm')">
              {{ confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
