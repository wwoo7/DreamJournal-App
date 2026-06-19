// Runtime gate for the Apple Intelligence path. AppleFoundationModels.isAvailable() is
// true only on an Apple-Intelligence-capable device (iPhone 15 Pro / all iPhone 16+)
// running iOS 26 with the feature enabled and the system model ready — false on the
// simulator, Expo Go, older devices, and in tests. Wrapped so a missing native module
// can never throw at the call site.
import { AppleFoundationModels } from '@react-native-ai/apple';

let logged = false;

export function appleAIAvailable(): boolean {
  try {
    const ok = AppleFoundationModels.isAvailable() === true;
    if (__DEV__ && !logged) {
      logged = true;
      console.log(`[ai] AppleFoundationModels.isAvailable() = ${ok}`);
    }
    return ok;
  } catch (e) {
    if (__DEV__ && !logged) {
      logged = true;
      console.warn('[ai] AppleFoundationModels.isAvailable() THREW (native module issue):', e);
    }
    return false;
  }
}
