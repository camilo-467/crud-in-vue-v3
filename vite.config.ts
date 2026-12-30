import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  // Rutas relativas: el build funciona en la raíz de un dominio o dentro de una subcarpeta.
  base: './',
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Sin source maps en producción para no publicar el código fuente.
    sourcemap: false,
  },
})
