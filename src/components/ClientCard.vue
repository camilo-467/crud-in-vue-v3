<script setup lang="ts">
import { computed, useId } from 'vue'
import type { Client } from '@/types/client'
import UserIcon from './UserIcon.vue'

const props = defineProps<{
  client: Client
}>()

const emit = defineEmits<{
  'request-edit': [client: Client]
  'request-delete': [client: Client]
}>()

const titleId = useId()
const dateFormat = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' })
const registeredOn = computed(() => dateFormat.format(new Date(props.client.createdAt)))
const updatedOn = computed(() =>
  props.client.updatedAt ? dateFormat.format(new Date(props.client.updatedAt)) : '',
)
</script>

<template>
  <article :id="`client-${client.id}`" class="client-card" :aria-labelledby="titleId">
    <div class="client-card-avatar">
      <UserIcon />
    </div>
    <div class="client-card-body">
      <h3 :id="titleId" class="client-card-name">{{ client.fullName }}</h3>
      <dl class="client-card-details">
        <div>
          <dt>Documento</dt>
          <dd>{{ client.documentId }}</dd>
        </div>
        <div>
          <dt>Correo</dt>
          <dd>{{ client.email }}</dd>
        </div>
        <div>
          <dt>Teléfono</dt>
          <dd>{{ client.phone }}</dd>
        </div>
        <div v-if="client.city">
          <dt>Ciudad</dt>
          <dd>{{ client.city }}</dd>
        </div>
        <div>
          <dt>Registrado</dt>
          <dd>
            <time :datetime="client.createdAt">{{ registeredOn }}</time>
          </dd>
        </div>
        <div v-if="client.updatedAt">
          <dt>Editado</dt>
          <dd>
            <time :datetime="client.updatedAt">{{ updatedOn }}</time>
          </dd>
        </div>
      </dl>
    </div>
    <div class="client-card-actions">
      <button
        type="button"
        class="button edit-button"
        :aria-label="`Editar a ${client.fullName}`"
        @click="emit('request-edit', client)"
      >
        Editar
      </button>
      <button
        type="button"
        class="button button-danger-outline"
        :aria-label="`Eliminar a ${client.fullName}`"
        @click="emit('request-delete', client)"
      >
        Eliminar
      </button>
    </div>
  </article>
</template>
