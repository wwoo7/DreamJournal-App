// Tactile feedback for important actions. "Soft" is the gentle rubbery impact; selection
// is the light tick used on tab/option changes. Fire-and-forget and fully guarded — a
// no-op on the simulator (no haptic engine) and safe if the native module is absent.
import * as Haptics from 'expo-haptics';

function safe(run: () => Promise<void>) {
  try {
    run().catch(() => {});
  } catch {
    // native module unavailable — ignore
  }
}

export const haptics = {
  soft: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)),
  light: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  selection: () => safe(() => Haptics.selectionAsync()),
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
