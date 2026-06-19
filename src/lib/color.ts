// Hex → rgba string. Used for fade-to-background gradients: fading from a color at
// 0 alpha avoids the gray midtones you get interpolating from CSS "transparent"
// (which is transparent *black*).
export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
