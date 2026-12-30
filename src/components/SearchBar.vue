<script setup lang="ts">
import { useId } from 'vue'
import { MAX_QUERY_LENGTH } from '@/domain/search'

defineProps<{
  /** Texto que resume los resultados, leído por lectores de pantalla. */
  resultsLabel: string
}>()

const model = defineModel<string>({ required: true })

const inputId = useId()
</script>

<template>
  <div class="search" role="search">
    <label :for="inputId">Buscar clientes</label>
    <input
      :id="inputId"
      v-model="model"
      type="search"
      name="q"
      autocomplete="off"
      spellcheck="false"
      placeholder="Nombre, documento, correo o ciudad"
      :maxlength="MAX_QUERY_LENGTH"
      :aria-describedby="`${inputId}-results`"
    />
    <p :id="`${inputId}-results`" class="search-results" aria-live="polite">{{ resultsLabel }}</p>
  </div>
</template>
