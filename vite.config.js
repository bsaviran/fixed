import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative paths, so the build works both locally and on GitHub Pages (/fixed/).
  base: './',
  plugins: [react()],
  server: { port: 5173, open: true },
});
