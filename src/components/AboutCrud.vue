<script setup lang="ts">
import { FIELD_LIMITS, PHONE_DIGITS } from '@/domain/clientRules'

// Las cuatro operaciones del CRUD y dónde se ven en esta app.
const operations = [
  {
    letter: 'C',
    name: 'Crear',
    english: 'Create',
    text: 'Registrar un cliente nuevo con el formulario.',
  },
  {
    letter: 'R',
    name: 'Listar',
    english: 'Read',
    text: 'Ver todos los clientes en tarjetas y buscarlos por nombre, documento, correo o ciudad.',
  },
  {
    letter: 'U',
    name: 'Editar',
    english: 'Update',
    text: 'Cambiar los datos de un cliente con el botón Editar de su tarjeta.',
  },
  {
    letter: 'D',
    name: 'Eliminar',
    english: 'Delete',
    text: 'Borrar un cliente después de confirmarlo en una ventana emergente; un aviso confirma que se eliminó.',
  },
] as const

// Cada regla se arma con los mismos límites que usa la validación real.
const rules = [
  {
    field: 'Nombre',
    rule: `Solo letras (con tildes y ñ), espacios, puntos, apóstrofos y guiones; de ${FIELD_LIMITS.fullName.min} a ${FIELD_LIMITS.fullName.max} caracteres.`,
  },
  {
    field: 'Documento',
    rule: `Letras y números, de ${FIELD_LIMITS.documentId.min} a ${FIELD_LIMITS.documentId.max} caracteres; no se puede repetir.`,
  },
  {
    field: 'Correo',
    rule: 'Debe tener formato de correo, por ejemplo nombre@dominio.com.',
  },
  {
    field: 'Teléfono',
    rule: `Números, espacios, guiones, paréntesis y un + inicial; de ${PHONE_DIGITS.min} a ${PHONE_DIGITS.max} dígitos.`,
  },
  {
    field: 'Ciudad',
    rule: `Opcional; si se escribe, solo texto de hasta ${FIELD_LIMITS.city.max} caracteres.`,
  },
] as const

const stack = [
  {
    name: 'Vue 3',
    text: 'Composition API con script setup, componentes pequeños y un composable para el estado.',
  },
  {
    name: 'TypeScript estricto',
    text: 'Tipos para clientes, errores y resultados; el compilador revisa todo el proyecto.',
  },
  {
    name: 'SCSS',
    text: 'Estilos en parciales con variables, mixins, funciones y anidación, compilados con Sass por Vite.',
  },
  {
    name: 'Pruebas unitarias',
    text: 'Vitest y Vue Test Utils prueban las validaciones, la búsqueda, el guardado y los flujos de la interfaz.',
  },
  {
    name: 'Validaciones',
    text: 'Cada campo se valida antes de guardar, y también lo que se lee del navegador.',
  },
  {
    name: 'Cloudflare Workers',
    text: 'Desplegada como sitio estático desde GitHub: cada cambio en main se publica solo, con cabeceras de seguridad (CSP) definidas en _headers.',
  },
  {
    name: 'Accesibilidad',
    text: 'Etiquetas, mensajes de error asociados a cada campo y un diálogo usable con teclado (WCAG 2.2 AA).',
  },
] as const
</script>

<template>
  <section class="panel about" aria-labelledby="about-heading">
    <h2 id="about-heading">¿Qué es un CRUD?</h2>
    <p class="about-intro">
      CRUD son las cuatro operaciones básicas para manejar datos: crear, leer, actualizar y
      eliminar. Esta app las aplica a una lista de clientes.
    </p>

    <ul class="crud-grid">
      <li v-for="op in operations" :key="op.letter" class="crud-item">
        <span class="crud-letter" aria-hidden="true">{{ op.letter }}</span>
        <div>
          <h3>
            {{ op.name }} <span class="crud-english" lang="en">({{ op.english }})</span>
          </h3>
          <p>{{ op.text }}</p>
        </div>
      </li>
    </ul>

    <h3 class="about-subheading">Cómo está hecho</h3>
    <ul class="stack-list">
      <li v-for="item in stack" :key="item.name">
        <strong>{{ item.name }}:</strong> {{ item.text }}
      </li>
    </ul>

    <h3 class="about-subheading">Reglas de cada campo</h3>
    <dl class="rules-list">
      <div v-for="item in rules" :key="item.field">
        <dt>{{ item.field }}</dt>
        <dd>{{ item.rule }}</dd>
      </div>
    </dl>
  </section>
</template>
