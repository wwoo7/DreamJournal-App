// Tag/topic color resolution — deterministic per label, never hardcoded per screen.
// A label in the active palette's map wins; otherwise it hashes into that palette's
// own hues, so colors stay palette-consistent and reproducible.
import type { Palette } from '@/design/tokens';

export interface TagLike {
  label: string;
  category: 'mood' | 'theme';
  colorKey?: string | null;
}

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function tagColor(tag: TagLike, palette: Palette): string {
  const map = tag.category === 'mood' ? palette.moods : palette.topics;
  const key = (tag.colorKey ?? tag.label).trim().toLowerCase();
  if (map[key]) return map[key];
  const wheel = Object.values(map);
  return wheel[hashString(key) % wheel.length];
}
