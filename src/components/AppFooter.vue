<script setup lang="ts">
import GitHubIcon from './GitHubIcon.vue'

const GITHUB_URL = 'https://github.com/camilo-467'
</script>

<template>
  <footer class="app-footer">
    <a class="credit-link" :href="GITHUB_URL" target="_blank" rel="noopener noreferrer">
      <GitHubIcon />
      <span>Creado por Juan Camilo Corrales Ortiz</span>
      <span class="visually-hidden">(GitHub, se abre en una pestaña nueva)</span>
    </a>
  </footer>
</template>
