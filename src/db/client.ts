// Drizzle client over expo-sqlite (a native module already in the dev build).
// `enableChangeListener` powers drizzle's useLiveQuery so screens react to writes.
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

export const expoDb = openDatabaseSync('dreamjournal.db', { enableChangeListener: true });

export const db = drizzle(expoDb, { schema });
export { schema };
