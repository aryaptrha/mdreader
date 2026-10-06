import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative base so the built app works unchanged whether it is served from a
  // GitHub Pages project path (e.g. /md-reader/), a user page, a custom domain,
  // or any other static host.
  base: './',
  plugins: [react(), tailwindcss()],
});
