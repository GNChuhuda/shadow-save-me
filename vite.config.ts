import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/shadow-save-me/',
  build: {
    // The 3D scene (Three.js) is a separate chunk loaded only when a level starts.
    chunkSizeWarningLimit: 700,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
