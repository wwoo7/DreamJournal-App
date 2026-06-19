// Home greeting — computed from the current hour + profile name. Never hardcoded.
export type TimeOfDay = 'morning' | 'afternoon' | 'evening';

export function timeOfDay(now: Date): TimeOfDay {
  const h = now.getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}

const LABEL: Record<TimeOfDay, string> = {
  morning: 'Good Morning',
  afternoon: 'Good Afternoon',
  evening: 'Good Evening',
};

/** "Good Morning, Jessica" — or just "Good Morning" when no name is set. */
export function greeting(now: Date, name?: string): string {
  const base = LABEL[timeOfDay(now)];
  const trimmed = name?.trim();
  return trimmed ? `${base}, ${trimmed}` : base;
}
