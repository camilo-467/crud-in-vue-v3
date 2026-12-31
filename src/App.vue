<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import type { Client, ClientDraft } from '@/types/client'
import type { SaveResult } from '@/composables/useClients'
import { useClients, type UseClientsOptions } from '@/composables/useClients'
import ClientForm from '@/components/ClientForm.vue'
import SearchBar from '@/components/SearchBar.vue'
import ClientList from '@/components/ClientList.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import AboutCrud from '@/components/AboutCrud.vue'
import AppFooter from '@/components/AppFooter.vue'
import SuccessToast from '@/components/SuccessToast.vue'

const props = defineProps<{
  /** Solo para pruebas: permite inyectar almacenamiento, ids y reloj. */
  clientsOptions?: UseClientsOptions
}>()

const {
  clients,
  filteredClients,
  query,
  persisted,
  discardedOnLoad,
  setQuery,
  addClient,
  updateClient,
  removeClient,
} = useClients(props.clientsOptions)

const announcement = ref('')
/** Aviso visible de éxito (por ejemplo, tras eliminar). */
const toastMessage = ref<string | null>(null)
const pendingDelete = ref<Client | null>(null)
const editingClient = ref<Client | null>(null)
const listHeadingRef = useTemplateRef<HTMLHeadingElement>('listHeading')

const searchModel = computed({
  get: () => query.value,
  set: (value: string) => setQuery(value),
})

const resultsLabel = computed(() => {
  const total = clients.value.length
  const shown = filteredClients.value.length
  if (query.value.trim() === '') return total === 1 ? '1 cliente' : `${total} clientes`
  return `${shown} de ${total} ${total === 1 ? 'cliente' : 'clientes'}`
})

function announce(message: string): void {
  // Vaciar primero asegura que el lector de pantalla repita mensajes iguales.
  announcement.value = ''
  void nextTick(() => {
    announcement.value = message
  })
}

/** El formulario sirve para crear y para editar: aquí se decide cuál según el estado. */
function saveDraft(draft: ClientDraft): SaveResult {
  return editingClient.value ? updateClient(editingClient.value.id, draft) : addClient(draft)
}

async function onSaved(client: Client): Promise<void> {
  if (!editingClient.value) {
    announce(`Cliente ${client.fullName} registrado.`)
    return
  }
  editingClient.value = null
  announce(`Cliente ${client.fullName} actualizado.`)
  await focusCardOrList(client.id)
}

function onRequestEdit(client: Client): void {
  editingClient.value = client
}

async function onCancelEdit(): Promise<void> {
  const client = editingClient.value
  editingClient.value = null
  if (client) await focusCardOrList(client.id)
}

/** Devuelve el foco al botón Editar de la tarjeta; si no se ve (por la búsqueda), al título. */
async function focusCardOrList(id: string): Promise<void> {
  await nextTick()
  const button = document.getElementById(`client-${id}`)?.querySelector<HTMLElement>('.edit-button')
  if (button) button.focus()
  else listHeadingRef.value?.focus()
}

function onRequestDelete(client: Client): void {
  toastMessage.value = null
  pendingDelete.value = client
}

function onCancelDelete(): void {
  pendingDelete.value = null
}

async function onConfirmDelete(): Promise<void> {
  const target = pendingDelete.value
  pendingDelete.value = null
  if (!target) return
  if (editingClient.value?.id === target.id) editingClient.value = null
  const removed = removeClient(target.id)
  // El aviso visible ya es una región role="status": no se repite en la región oculta.
  if (removed) toastMessage.value = `Se eliminó correctamente a ${removed.fullName}.`
  // La tarjeta que tenía el foco ya no existe: lo llevamos al título de la lista.
  await nextTick()
  listHeadingRef.value?.focus()
}
</script>

<template>
  <div class="layout">
    <header class="app-header">
      <h1>Clientes</h1>
      <p class="app-subtitle">
        Registra, busca, edita y elimina clientes. Los datos se guardan solo en este navegador.
      </p>
    </header>

    <main class="app-main">
      <div v-if="!persisted" class="notice notice-warning" role="alert">
        No se pudieron guardar los cambios en este navegador. Seguirán aquí hasta que cierres la
        pestaña.
      </div>
      <div v-if="discardedOnLoad > 0" class="notice notice-warning" role="status">
        Se ignoraron {{ discardedOnLoad }} registros guardados que no eran válidos.
      </div>

      <section class="panel" aria-labelledby="form-heading">
        <h2 id="form-heading">{{ editingClient ? 'Editar cliente' : 'Registrar cliente' }}</h2>
        <Transition name="fade">
          <p v-if="editingClient" class="editing-note">
            Estás editando a <strong>{{ editingClient.fullName }}</strong>.
          </p>
        </Transition>
        <ClientForm
          :save="saveDraft"
          :editing="editingClient"
          @saved="onSaved"
          @cancel-edit="onCancelEdit"
        />
      </section>

      <section class="panel" aria-labelledby="list-heading">
        <h2 id="list-heading" ref="listHeading" tabindex="-1">Lista de clientes</h2>
        <SearchBar v-model="searchModel" :results-label="resultsLabel" />
        <ClientList
          :clients="filteredClients"
          :filtered="clients.length > 0"
          @request-edit="onRequestEdit"
          @request-delete="onRequestDelete"
        />
      </section>

      <AboutCrud />
    </main>

    <AppFooter />

    <SuccessToast :message="toastMessage" @close="toastMessage = null" />

    <p class="visually-hidden" role="status" aria-live="polite">{{ announcement }}</p>

    <ConfirmDialog
      :open="pendingDelete !== null"
      title="Eliminar cliente"
      :message="`¿Estás seguro de eliminar a ${pendingDelete?.fullName ?? ''}? Esta acción no se puede deshacer.`"
      confirm-label="Sí, eliminar"
      cancel-label="Cancelar"
      @confirm="onConfirmDelete"
      @cancel="onCancelDelete"
    />
  </div>
</template>
