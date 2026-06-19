// Shared device-local key/value backing for the singular app state (flags + prefs)
// — the UserDefaults analog. Collections live in expo-sqlite/Drizzle (src/db).
// react-native-mmkv v4 (Nitro) constructs instances via createMMKV, not `new MMKV()`.
import { createMMKV } from 'react-native-mmkv';

export const mmkv = createMMKV({ id: 'dreamjournal' });

export const mmkvJSONStorage = {
  getItem: (name: string) => mmkv.getString(name) ?? null,
  setItem: (name: string, value: string) => mmkv.set(name, value),
  removeItem: (name: string) => {
    mmkv.remove(name);
  },
};
