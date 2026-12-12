/**
 * Test runner only. `npm run build` still uses vite.config.ts, and tsconfig
 * excludes the test files, so the production build does not typecheck them.
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
