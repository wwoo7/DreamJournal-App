import type { Config } from 'drizzle-kit';

// Generates SQL migrations for the Expo SQLite driver into ./drizzle.
// Run: npx drizzle-kit generate
export default {
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  driver: 'expo',
} satisfies Config;
