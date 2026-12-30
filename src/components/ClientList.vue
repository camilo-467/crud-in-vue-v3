<script setup lang="ts">
import type { Client } from '@/types/client'
import ClientCard from './ClientCard.vue'

defineProps<{
  clients: readonly Client[]
  /** true si hay clientes guardados pero la búsqueda no encontró ninguno. */
  filtered: boolean
}>()

const emit = defineEmits<{
  'request-edit': [client: Client]
  'request-delete': [client: Client]
}>()
</script>

<template>
  <ul v-if="clients.length > 0" class="client-list">
    <li v-for="client in clients" :key="client.id">
      <ClientCard
        :client="client"
        @request-edit="emit('request-edit', $event)"
        @request-delete="emit('request-delete', $event)"
      />
    </li>
  </ul>
  <p v-else-if="filtered" class="empty-state">Ningún cliente coincide con la búsqueda.</p>
  <p v-else class="empty-state">Todavía no hay clientes. Registra el primero con el formulario.</p>
</template>
