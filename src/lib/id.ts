// Small unique id for new rows (no uuid dependency).
export function newId(prefix = 'd'): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
