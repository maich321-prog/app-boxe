/// <reference types="vitest/config" />
import preact from '@preact/preset-vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Hébergée sur GitHub Pages : https://<compte>.github.io/app-boxe/ (le dev reste sur « / »; le preview imite la production).
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/app-boxe/' : '/',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'] },
      manifest: {
        name: 'App boxe',
        short_name: 'Boxe',
        lang: 'fr',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        background_color: '#121418',
        theme_color: '#121418',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'jsdom' },
}))
