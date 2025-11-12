import { defineConfig } from 'vite'
import { resolve } from 'path'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  // Retire React car on utilise du vanilla JS modulaire
  plugins: [],
  
  // Configuration pour le développement
  server: {
    port: 3000,
    open: true, // Ouvre automatiquement le navigateur
    host: true  // Permet l'accès depuis le réseau local
  },
  
  // Configuration du build
  build: {
    outDir: 'dist',
    sourcemap: true,
    
    // Configuration pour plusieurs points d'entrée
    rollupOptions: {
      input: {
        main: resolve(fileURLToPath(new URL('.', import.meta.url)), 'index-optimized.html'),
        legacy: resolve(fileURLToPath(new URL('.', import.meta.url)), 'demo58.html') // Garde l'ancien pour comparaison
      }
    }
  },
  
  // Alias pour imports plus propres
  resolve: {
    alias: {
      '@': resolve(fileURLToPath(new URL('.', import.meta.url)), './src'),
      '@core': resolve(fileURLToPath(new URL('.', import.meta.url)), './src/core'),
      '@ui': resolve(fileURLToPath(new URL('.', import.meta.url)), './src/ui'),
      '@utils': resolve(fileURLToPath(new URL('.', import.meta.url)), './src/utils'),
      '@styles': resolve(fileURLToPath(new URL('.', import.meta.url)), './src/styles')
    }
  },
  
  // Configuration CSS
  css: {
    devSourcemap: true
  },
  
  // Optimisations pour le développement
  optimizeDeps: {
    include: []
  }
})
