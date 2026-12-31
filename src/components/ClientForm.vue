<script setup lang="ts">
import { nextTick, reactive, ref, useId, useTemplateRef, watch } from 'vue'
import type { Client, ClientDraft, ClientErrors, ClientField } from '@/types/client'
import type { SaveResult } from '@/composables/useClients'
import { FIELD_LIMITS } from '@/domain/clientRules'

const props = withDefaults(
  defineProps<{
    /** Guarda el borrador y devuelve el resultado (con errores por campo si falla). */
    save: (draft: ClientDraft) => SaveResult
    /** Cliente que se está editando; null para registrar uno nuevo. */
    editing?: Client | null
  }>(),
  { editing: null },
)

const emit = defineEmits<{
  saved: [client: Client]
  'cancel-edit': []
}>()

// Orden de los campos: se usa para enfocar el primer campo con error.
const FIELD_ORDER: readonly ClientField[] = ['fullName', 'documentId', 'email', 'phone', 'city']

const uid = useId()
const fieldId = (field: ClientField): string => `${uid}-${field}`
const errorId = (field: ClientField): string => `${uid}-${field}-error`

const emptyDraft = (): ClientDraft => ({
  fullName: '',
  documentId: '',
  email: '',
  phone: '',
  city: '',
})

const draft = reactive<ClientDraft>(emptyDraft())
const errors = ref<ClientErrors>({})
const formRef = useTemplateRef<HTMLFormElement>('form')

function describedBy(field: ClientField, hintId?: string): string | undefined {
  const ids = [hintId, errors.value[field] ? errorId(field) : undefined].filter(Boolean)
  return ids.length > 0 ? ids.join(' ') : undefined
}

async function focusField(field: ClientField): Promise<void> {
  await nextTick()
  const input = formRef.value?.elements.namedItem(field)
  if (input instanceof HTMLInputElement) input.focus()
}

// Al empezar a editar, el formulario se llena con los datos del cliente y recibe el foco.
watch(
  () => props.editing,
  async (client) => {
    errors.value = {}
    if (client) {
      Object.assign(draft, {
        fullName: client.fullName,
        documentId: client.documentId,
        email: client.email,
        phone: client.phone,
        city: client.city,
      })
      await focusField('fullName')
    } else {
      Object.assign(draft, emptyDraft())
    }
  },
)

async function onSubmit(): Promise<void> {
  const result = props.save({ ...draft })
  if (!result.ok) {
    errors.value = result.errors
    const firstInvalid = FIELD_ORDER.find((field) => result.errors[field])
    if (firstInvalid) await focusField(firstInvalid)
    return
  }
  errors.value = {}
  const wasEditing = props.editing !== null
  Object.assign(draft, emptyDraft())
  emit('saved', result.client)
  // Tras editar, el padre decide a dónde va el foco; tras registrar, se queda en el formulario.
  if (!wasEditing) await focusField('fullName')
}

/** Al corregir un campo, quita su error para no dejar un mensaje desactualizado. */
function clearError(field: ClientField): void {
  if (!errors.value[field]) return
  const next = { ...errors.value }
  delete next[field]
  errors.value = next
}
</script>

<template>
  <form ref="form" class="client-form" novalidate @submit.prevent="onSubmit">
    <p class="form-note">
      Los campos marcados con <span aria-hidden="true">*</span> son obligatorios.
    </p>

    <div class="field">
      <label :for="fieldId('fullName')">Nombre completo <span aria-hidden="true">*</span></label>
      <input
        :id="fieldId('fullName')"
        v-model="draft.fullName"
        type="text"
        name="fullName"
        autocomplete="name"
        required
        :maxlength="FIELD_LIMITS.fullName.max"
        :aria-invalid="errors.fullName ? 'true' : 'false'"
        :aria-describedby="describedBy('fullName')"
        @input="clearError('fullName')"
      />
      <Transition name="field-error">
        <p v-if="errors.fullName" :id="errorId('fullName')" class="field-error">
          {{ errors.fullName }}
        </p>
      </Transition>
    </div>

    <div class="field">
      <label :for="fieldId('documentId')"
        >Número de documento <span aria-hidden="true">*</span></label
      >
      <input
        :id="fieldId('documentId')"
        v-model="draft.documentId"
        type="text"
        name="documentId"
        autocomplete="off"
        spellcheck="false"
        required
        :maxlength="FIELD_LIMITS.documentId.max + 5"
        :aria-invalid="errors.documentId ? 'true' : 'false'"
        :aria-describedby="describedBy('documentId', `${uid}-documentId-hint`)"
        @input="clearError('documentId')"
      />
      <p :id="`${uid}-documentId-hint`" class="field-hint">Cédula, pasaporte o NIT, sin puntos.</p>
      <Transition name="field-error">
        <p v-if="errors.documentId" :id="errorId('documentId')" class="field-error">
          {{ errors.documentId }}
        </p>
      </Transition>
    </div>

    <div class="field">
      <label :for="fieldId('email')">Correo electrónico <span aria-hidden="true">*</span></label>
      <input
        :id="fieldId('email')"
        v-model="draft.email"
        type="email"
        name="email"
        autocomplete="email"
        spellcheck="false"
        required
        :maxlength="FIELD_LIMITS.email.max"
        :aria-invalid="errors.email ? 'true' : 'false'"
        :aria-describedby="describedBy('email')"
        @input="clearError('email')"
      />
      <Transition name="field-error">
        <p v-if="errors.email" :id="errorId('email')" class="field-error">{{ errors.email }}</p>
      </Transition>
    </div>

    <div class="field">
      <label :for="fieldId('phone')">Teléfono <span aria-hidden="true">*</span></label>
      <input
        :id="fieldId('phone')"
        v-model="draft.phone"
        type="tel"
        name="phone"
        autocomplete="tel"
        inputmode="tel"
        required
        :maxlength="FIELD_LIMITS.phone.max"
        :aria-invalid="errors.phone ? 'true' : 'false'"
        :aria-describedby="describedBy('phone', `${uid}-phone-hint`)"
        @input="clearError('phone')"
      />
      <p :id="`${uid}-phone-hint`" class="field-hint">Por ejemplo +57 300 123 4567.</p>
      <Transition name="field-error">
        <p v-if="errors.phone" :id="errorId('phone')" class="field-error">{{ errors.phone }}</p>
      </Transition>
    </div>

    <div class="field">
      <label :for="fieldId('city')">Ciudad <span class="optional">(opcional)</span></label>
      <input
        :id="fieldId('city')"
        v-model="draft.city"
        type="text"
        name="city"
        autocomplete="address-level2"
        :maxlength="FIELD_LIMITS.city.max"
        :aria-invalid="errors.city ? 'true' : 'false'"
        :aria-describedby="describedBy('city')"
        @input="clearError('city')"
      />
      <Transition name="field-error">
        <p v-if="errors.city" :id="errorId('city')" class="field-error">{{ errors.city }}</p>
      </Transition>
    </div>

    <div class="form-actions">
      <button type="submit" class="button button-primary">
        {{ editing ? 'Guardar cambios' : 'Registrar cliente' }}
      </button>
      <button v-if="editing" type="button" class="button" @click="emit('cancel-edit')">
        Cancelar edición
      </button>
    </div>
  </form>
</template>
