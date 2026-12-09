import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['tests/int/**/*.int.spec.ts'],
    // Each file starts Payload, which pushes the dev schema: one file at a time, with time to boot.
    fileParallelism: false,
    hookTimeout: 60_000,
    // Form tests wait for emails in Mailpit.
    testTimeout: 30_000,
  },
})
