import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Run the tests in a timezone west of UTC. Date bugs (like toISOString() giving
// tomorrow's date in the evening) only show up there.
process.env.TZ = 'America/Port-au-Prince'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
})
