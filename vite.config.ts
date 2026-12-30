import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative paths, so the build works at any address (GitHub Pages serves it under /<repo>/).
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      workbox: { importScripts: ['push-sw.js'], globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], globIgnores: ['**/*{cyrillic,vietnamese}*'] },
      manifest: {
        name: 'Little',
        short_name: 'Little',
        description: 'Small steps, meaningful progress.',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#F8F6F1',
        theme_color: '#F8F6F1',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
