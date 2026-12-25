import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { compression } from 'vite-plugin-compression2';

import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [react(), compression({ algorithm: 'brotli' }), cloudflare()],
  build: {
    rolldownOptions: {
      output: {
        // src/utils/loadMotion.js imports gsap, ScrollTrigger and lenis
        // together, so keep them in one chunk instead of the three Rolldown
        // would emit per dynamic import. They are always fetched at the same
        // moment, and one request beats three.
        codeSplitting: {
          groups: [
            {
              name: 'motion',
              test: /node_modules[/\\](gsap|lenis)[/\\]/,
            },
          ],
        },
      },
    },
  },
})
