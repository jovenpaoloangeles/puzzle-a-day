import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  // Base path for GitHub Pages deployment
  base: '/puzzle-a-day/',
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // The Playwright specs run separately, with `npx playwright test`.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
});
